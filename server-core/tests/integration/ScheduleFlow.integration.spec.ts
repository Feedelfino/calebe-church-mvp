import request from 'supertest';
import { createApp } from '../../src/presentation/http/app';
import { InMemoryUserRepository } from '../repositories/InMemoryUserRepository';
import { InMemoryAuditLogRepository } from '../repositories/InMemoryAuditLogRepository';
import { InMemoryScheduleRepository } from '../repositories/InMemoryScheduleRepository';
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

describe('Fluxo HTTP da Agenda Unificada (Integração)', () => {
  let userRepository: InMemoryUserRepository;
  let auditLogRepository: InMemoryAuditLogRepository;
  let scheduleRepository: InMemoryScheduleRepository;
  let app: ReturnType<typeof createApp>;

  beforeEach(async () => {
    userRepository = new InMemoryUserRepository();
    auditLogRepository = new InMemoryAuditLogRepository();
    scheduleRepository = new InMemoryScheduleRepository();
    const hasher = new BcryptHasher(4);
    const tokenProvider = new JwtTokenProvider('calebe-schedule-secret', '1h');

    const passHash = await hasher.hash('Senha@2026');

    await userRepository.save(
      User.restore({
        id: 'louvor-1',
        internalCode: 'CCB-002',
        fullName: 'Marcos Louvor',
        birthDate: new Date('1995-03-10'),
        email: 'louvor@calebechurch.com',
        password: Password.fromHash(passHash),
        cargo: 'Líder de Louvor',
        role: 'LOUVOR',
        status: 'ACTIVE',
      })
    );

    await userRepository.save(
      User.restore({
        id: 'sec-1',
        internalCode: 'CCB-003',
        fullName: 'Ana Secretariado',
        birthDate: new Date('1991-07-20'),
        email: 'secretaria@calebechurch.com',
        password: Password.fromHash(passHash),
        cargo: 'Secretária',
        role: 'SECRETARIADO',
        status: 'ACTIVE',
      })
    );

    app = createApp({
      userRepository,
      auditLogRepository,
      scheduleRepository,
      hasher,
      tokenProvider,
      captchaVerifier: new FakeCaptchaVerifier(),
    });
  });

  it('deve permitir solicitação pelo LOUVOR, bloquear moderação pelo LOUVOR (403), aprovar pelo SECRETARIADO (200) e bloquear choque de horário (409)', async () => {
    const louvorLogin = await request(app).post('/api/auth/login').send({
      email: 'louvor@calebechurch.com',
      password: 'Senha@2026',
      captchaToken: 'valid-captcha-token',
    });
    const louvorCookie = louvorLogin.headers['set-cookie'];

    const createRes = await request(app)
      .post('/api/schedules')
      .set('Cookie', louvorCookie)
      .send({
        title: 'Ensaio Geral de Domingo',
        description: 'Passagem de som',
        startDate: '2026-12-25T19:00:00Z',
        endDate: '2026-12-25T21:00:00Z',
        department: 'Ministério de Louvor',
      });

    expect(createRes.status).toBe(201);
    expect(createRes.body.status).toBe('REQUESTED');
    const eventId = createRes.body.id;

    const forbiddenApprove = await request(app)
      .patch(`/api/schedules/${eventId}/moderate`)
      .set('Cookie', louvorCookie)
      .send({ decision: 'APPROVE' });

    expect(forbiddenApprove.status).toBe(403);

    const secLogin = await request(app).post('/api/auth/login').send({
      email: 'secretaria@calebechurch.com',
      password: 'Senha@2026',
      captchaToken: 'valid-captcha-token',
    });
    const secCookie = secLogin.headers['set-cookie'];

    const approveRes = await request(app)
      .patch(`/api/schedules/${eventId}/moderate`)
      .set('Cookie', secCookie)
      .send({ decision: 'APPROVE' });

    expect(approveRes.status).toBe(200);
    expect(approveRes.body.status).toBe('APPROVED');
    expect(auditLogRepository.logs).toHaveLength(1);

    const conflictRes = await request(app)
      .post('/api/schedules')
      .set('Cookie', louvorCookie)
      .send({
        title: 'Ensaio Extra',
        startDate: '2026-12-25T20:00:00Z',
        endDate: '2026-12-25T22:00:00Z',
        department: 'Ministério de Louvor',
      });

    expect(conflictRes.status).toBe(409);
  });
});
