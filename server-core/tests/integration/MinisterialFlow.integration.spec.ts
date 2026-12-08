import request from 'supertest';
import { createApp } from '../../src/presentation/http/app';
import { InMemoryUserRepository } from '../repositories/InMemoryUserRepository';
import { InMemoryAuditLogRepository } from '../repositories/InMemoryAuditLogRepository';
import { PastoralNote } from '../../src/domain/entities/PastoralNote';
import { IPastoralRepository } from '../../src/domain/repositories/IPastoralRepository';
import { Sermon } from '../../src/domain/entities/Sermon';
import { ISermonRepository } from '../../src/domain/repositories/ISermonRepository';
import { BcryptHasher } from '../../src/infrastructure/security/BcryptHasher';
import { JwtTokenProvider } from '../../src/infrastructure/security/JwtTokenProvider';
import { Aes256Encryptor } from '../../src/infrastructure/security/Aes256Encryptor';
import { User, SystemRole } from '../../src/domain/entities/User';
import { Password } from '../../src/domain/value-objects/Password';
import { SESSION_COOKIE_NAME } from '../../src/presentation/http/middlewares/ensureAuthenticated';

class InMemoryPastoralRepository implements IPastoralRepository {
  public notes: PastoralNote[] = [];

  async save(note: PastoralNote): Promise<void> {
    this.notes.push(note);
  }

  async findAll(): Promise<PastoralNote[]> {
    return this.notes;
  }
}

class InMemorySermonRepository implements ISermonRepository {
  public sermons: Sermon[] = [];

  async save(sermon: Sermon): Promise<void> {
    this.sermons.push(sermon);
  }

  async findByAuthor(authorId: string): Promise<Sermon[]> {
    return this.sermons.filter((s) => s.authorId === authorId);
  }
}

describe('Fluxo HTTP da Área Ministerial (Pastoral & Sermões)', () => {
  const jwtSecret = 'test-secret-sprint-3';
  const aesKey = '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef';

  let userRepository: InMemoryUserRepository;
  let pastoralRepository: InMemoryPastoralRepository;
  let sermonRepository: InMemorySermonRepository;
  let tokenProvider: JwtTokenProvider;
  let app: ReturnType<typeof createApp>;

  const makeCookieFor = async (id: string, code: string, role: SystemRole) => {
    const user = User.restore({
      id,
      internalCode: code,
      fullName: `Líder ${id}`,
      birthDate: new Date('1985-05-05'),
      email: `${id}@calebechurch.com`,
      password: Password.fromHash('hashed'),
      role,
      status: 'ACTIVE',
    });
    await userRepository.save(user);

    const token = tokenProvider.sign({
      userId: id,
      internalCode: code,
      fullName: user.fullName,
      role,
    });

    return `${SESSION_COOKIE_NAME}=${token}`;
  };

  beforeEach(() => {
    userRepository = new InMemoryUserRepository();
    pastoralRepository = new InMemoryPastoralRepository();
    sermonRepository = new InMemorySermonRepository();
    tokenProvider = new JwtTokenProvider(jwtSecret);

    app = createApp({
      userRepository,
      auditLogRepository: new InMemoryAuditLogRepository(),
      pastoralRepository,
      encryptor: new Aes256Encryptor(aesKey),
      sermonRepository,
      hasher: new BcryptHasher(4),
      tokenProvider,
      captchaVerifier: { verify: async () => true },
    });
  });

  it('deve criptografar registros pastorais no banco, isolar leitura por autor e permitir visão global ao MASTER', async () => {
    const pastor1Cookie = await makeCookieFor('pastor-1', 'CCB-002', 'ADMIN');
    const pastor2Cookie = await makeCookieFor('pastor-2', 'CCB-003', 'ADMIN');
    const masterCookie = await makeCookieFor('master-1', 'CCB-001', 'MASTER');
    const oficialCookie = await makeCookieFor('oficial-1', 'CCB-004', 'OFICIAIS');

    // 1. Pastor 1 registra atendimento confidencial
    const createRes = await request(app)
      .post('/api/pastoral')
      .set('Cookie', pastor1Cookie)
      .send({
        memberName: 'Gabriel Santos',
        category: 'Discipulado',
        summary: 'Acompanhamento de batismo e integração.',
        date: '2026-12-08T19:00:00.000Z',
      });

    expect(createRes.status).toBe(201);
    expect(createRes.body.encryptedSummary).toBeUndefined();
    // No repositório/banco o dado está cifrado em AES-256-GCM
    expect(pastoralRepository.notes[0].encryptedSummary).not.toContain('batismo');

    // 2. Pastor 2 não enxerga a nota do Pastor 1
    const pastor2List = await request(app).get('/api/pastoral').set('Cookie', pastor2Cookie);
    expect(pastor2List.status).toBe(200);
    expect(pastor2List.body).toHaveLength(0);

    // 3. Pastor 1 enxerga sua própria nota descriptografada
    const pastor1List = await request(app).get('/api/pastoral').set('Cookie', pastor1Cookie);
    expect(pastor1List.status).toBe(200);
    expect(pastor1List.body).toHaveLength(1);
    expect(pastoralRepository.notes[0].memberName).toBe('Gabriel Santos');
    expect(pastor1List.body[0].summary).toBe('Acompanhamento de batismo e integração.');

    // 4. MASTER enxerga e descriptografa
    const masterList = await request(app).get('/api/pastoral').set('Cookie', masterCookie);
    expect(masterList.status).toBe(200);
    expect(masterList.body).toHaveLength(1);

    // 5. Oficial comum recebe 403 Forbidden
    const blockedRes = await request(app).get('/api/pastoral').set('Cookie', oficialCookie);
    expect(blockedRes.status).toBe(403);
  });

  it('deve criar esboço de sermão estruturado carimbado com o código interno do pregador', async () => {
    const preacherCookie = await makeCookieFor('preacher-1', 'CCB-009', 'LOUVOR');

    const res = await request(app)
      .post('/api/sermons')
      .set('Cookie', preacherCookie)
      .send({
        eventHeader: 'CULTO DE ENCERRAMENTO DE ANO JOVENS ADULTOS',
        title: 'Teleios na Prática',
        sections: [
          {
            order: 1,
            heading: 'INTRODUÇÃO',
            scriptureRef: 'Colossenses 1:28',
            body: 'Maturidade cristã em cada área da vida.',
          },
        ],
      });

    expect(res.status).toBe(201);
    expect(res.body.authorInternalCode).toBe('CCB-009');
    expect(res.body.title).toBe('Teleios na Prática');
  });
});