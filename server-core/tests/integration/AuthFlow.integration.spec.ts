import request from 'supertest';
import { createApp } from '../../src/presentation/http/app';
import { InMemoryUserRepository } from '../repositories/InMemoryUserRepository';
import { InMemoryAuditLogRepository } from '../repositories/InMemoryAuditLogRepository';
import { BcryptHasher } from '../../src/infrastructure/security/BcryptHasher';
import { JwtTokenProvider } from '../../src/infrastructure/security/JwtTokenProvider';
import { ICaptchaVerifier } from '../../src/application/gateways/ICaptchaVerifier';
import { User } from '../../src/domain/entities/User';
import { Password } from '../../src/domain/value-objects/Password';

class FakeCaptchaVerifier implements ICaptchaVerifier {
  async verify(token: string): Promise<boolean> {
    return token === 'valid-captcha-token';
  }
}

describe('Fluxo Completo de Identidade e RBAC (Integração HTTP)', () => {
  let userRepository: InMemoryUserRepository;
  let auditLogRepository: InMemoryAuditLogRepository;
  let hasher: BcryptHasher;
  let tokenProvider: JwtTokenProvider;
  let captchaVerifier: FakeCaptchaVerifier;
  let app: ReturnType<typeof createApp>;

  beforeEach(async () => {
    userRepository = new InMemoryUserRepository();
    auditLogRepository = new InMemoryAuditLogRepository();
    hasher = new BcryptHasher(4); // Salt baixo nos testes para execução ultrarrápida
    tokenProvider = new JwtTokenProvider('calebe-integration-secret', '1h');
    captchaVerifier = new FakeCaptchaVerifier();

    // Cria o usuário MASTER inicial da igreja (Presidente/TI)
    const masterHash = await hasher.hash('Master@2026');
    const masterUser = User.restore({
      id: 'master-01',
      internalCode: 'CCB-001',
      fullName: 'Felipe Delfino',
      birthDate: new Date('1990-01-01'),
      email: 'master@calebechurch.com',
      password: Password.fromHash(masterHash),
      cargo: 'TI / Presidência',
      role: 'MASTER',
      status: 'ACTIVE',
    });
    await userRepository.save(masterUser);

    app = createApp({
      userRepository,
      auditLogRepository,
      hasher,
      tokenProvider,
      captchaVerifier,
    });
  });

  it('deve executar o ciclo completo: Primeiro Acesso -> Bloqueio Pending -> Aprovação Master -> Login com Cookie HttpOnly -> Bloqueio 403 RBAC -> Logout', async () => {
    // 1. Novo membro solicita Primeiro Acesso (Rota Pública)
    const registerRes = await request(app)
      .post('/api/auth/first-access')
      .send({
        fullName: 'Lucas Tesoureiro',
        birthDate: '1994-06-15',
        email: 'lucas@calebechurch.com',
        password: 'Lucas@2026',
        passwordConfirmation: 'Lucas@2026',
        cargo: 'Tesoureiro',
      });

    expect(registerRes.status).toBe(201);
    expect(registerRes.body.status).toBe('PENDING');
    expect(registerRes.body.internalCode).toBeNull();
    expect(registerRes.body.password).toBeUndefined(); // Nunca expõe senha ou hash

    const createdUserId = registerRes.body.id;
    expect(createdUserId).toBeDefined();

    // 2. Tentativa de login antes da aprovação Master deve ser bloqueada (HTTP 403)
    const pendingLoginRes = await request(app)
      .post('/api/auth/login')
      .send({
        email: 'lucas@calebechurch.com',
        password: 'Lucas@2026',
        captchaToken: 'valid-captcha-token',
      });

    expect(pendingLoginRes.status).toBe(403);
    expect(pendingLoginRes.body.error).toBe(
      'Seu cadastro está em análise pela equipe de administração/TI.'
    );

    // 3. Tentativa de aprovar sem estar autenticado deve retornar HTTP 401
    const unauthApproveRes = await request(app)
      .patch(`/api/master/users/${createdUserId}/approve`)
      .send({ assignedRole: 'FINANCEIRO' });

    expect(unauthApproveRes.status).toBe(401);

    // 4. Usuário MASTER realiza login e recebe Cookie HttpOnly blindado
    const masterLoginRes = await request(app)
      .post('/api/auth/login')
      .send({
        email: 'master@calebechurch.com',
        password: 'Master@2026',
        captchaToken: 'valid-captcha-token',
      });

    expect(masterLoginRes.status).toBe(200);
    expect(masterLoginRes.body.user).toEqual({
      userId: 'master-01',
      internalCode: 'CCB-001',
      fullName: 'Felipe Delfino',
      role: 'MASTER',
    });

    const masterCookies = masterLoginRes.headers['set-cookie'];
    expect(masterCookies).toBeDefined();
    expect(masterCookies[0]).toContain('calebe_session=');
    expect(masterCookies[0]).toContain('HttpOnly');
    expect(masterCookies[0]).toContain('SameSite=Strict');

    // 5. MASTER aprova o cadastro de Lucas enviando o Cookie HttpOnly
    const approveRes = await request(app)
      .patch(`/api/master/users/${createdUserId}/approve`)
      .set('Cookie', masterCookies)
      .send({ assignedRole: 'FINANCEIRO' });

    expect(approveRes.status).toBe(200);
    expect(approveRes.body.status).toBe('ACTIVE');
    expect(approveRes.body.role).toBe('FINANCEIRO');
    expect(approveRes.body.internalCode).toBe('CCB-002');
    expect(auditLogRepository.logs).toHaveLength(1);

    // 6. Agora Lucas (FINANCEIRO) consegue fazer login e recebe seu Cookie HttpOnly
    const lucasLoginRes = await request(app)
      .post('/api/auth/login')
      .send({
        email: 'lucas@calebechurch.com',
        password: 'Lucas@2026',
        captchaToken: 'valid-captcha-token',
      });

    expect(lucasLoginRes.status).toBe(200);
    const lucasCookies = lucasLoginRes.headers['set-cookie'];
    expect(lucasCookies[0]).toContain('HttpOnly');

    // 7. Lucas (FINANCEIRO) tenta acessar rota exclusiva MASTER -> Bloqueado com HTTP 403 Forbidden
    const forbiddenRes = await request(app)
      .patch('/api/master/users/qualquer-id/approve')
      .set('Cookie', lucasCookies)
      .send({ assignedRole: 'ADMIN' });

    expect(forbiddenRes.status).toBe(403);
    expect(forbiddenRes.body.error).toBe(
      'Acesso negado: você não possui permissão para acessar este recurso.'
    );

    // 8. Logout limpa o Cookie HttpOnly
    const logoutRes = await request(app)
      .post('/api/auth/logout')
      .set('Cookie', lucasCookies);

    expect(logoutRes.status).toBe(200);
    expect(logoutRes.headers['set-cookie'][0]).toContain('calebe_session=;');
  });
});