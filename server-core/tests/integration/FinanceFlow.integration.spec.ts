import request from 'supertest';
import { createApp } from '../../src/presentation/http/app';
import { InMemoryUserRepository } from '../repositories/InMemoryUserRepository';
import { InMemoryAuditLogRepository } from '../repositories/InMemoryAuditLogRepository';
import { ITransactionRepository } from '../../src/domain/repositories/ITransactionRepository';
import { Transaction } from '../../src/domain/entities/Transaction';
import { IReceiptOcrGateway, OcrExtractionResult } from '../../src/application/gateways/IReceiptOcrGateway';
import { BcryptHasher } from '../../src/infrastructure/security/BcryptHasher';
import { JwtTokenProvider } from '../../src/infrastructure/security/JwtTokenProvider';
import { SESSION_COOKIE_NAME } from '../../src/presentation/http/middlewares/ensureAuthenticated';
import { User } from '../../src/domain/entities/User';
import { Password } from '../../src/domain/value-objects/Password';

class InMemoryTransactionRepository implements ITransactionRepository {
  public transactions: Transaction[] = [];

  async save(transaction: Transaction): Promise<void> {
    this.transactions.push(transaction);
  }

  async findAll(): Promise<Transaction[]> {
    return this.transactions;
  }
}

class StubReceiptOcrGateway implements IReceiptOcrGateway {
  async extractFromReceipt(_receiptPath: string): Promise<OcrExtractionResult> {
    return {
      extractedDate: new Date('2026-12-08T14:00:00Z'),
      extractedAmount: 420.5,
      type: 'SAIDA',
      confidence: 0.95,
    };
  }
}

describe('Integração HTTP: Módulo Financeiro Blindado (/api/finance)', () => {
  const jwtSecret = 'test-secret-finance';
  const tokenProvider = new JwtTokenProvider(jwtSecret);
  let userRepository: InMemoryUserRepository;
  let auditLogRepository: InMemoryAuditLogRepository;
  let transactionRepository: InMemoryTransactionRepository;

  beforeEach(async () => {
    userRepository = new InMemoryUserRepository();
    auditLogRepository = new InMemoryAuditLogRepository();
    transactionRepository = new InMemoryTransactionRepository();

    await userRepository.save(
      User.restore({
        id: 'fin-user-1',
        internalCode: 'CCB-010',
        fullName: 'Tesoureiro Carlos',
        birthDate: new Date('1985-04-12'),
        email: 'tesouraria@calebechurch.com',
        password: Password.fromHash('hashed'),
        role: 'FINANCEIRO',
        status: 'ACTIVE',
      })
    );

    await userRepository.save(
      User.restore({
        id: 'louvor-user-1',
        internalCode: 'CCB-011',
        fullName: 'Músico Lucas',
        birthDate: new Date('1998-09-20'),
        email: 'louvor@calebechurch.com',
        password: Password.fromHash('hashed'),
        role: 'LOUVOR',
        status: 'ACTIVE',
      })
    );
  });

  const buildTestApp = () =>
    createApp({
      userRepository,
      auditLogRepository,
      transactionRepository,
      ocrGateway: new StubReceiptOcrGateway(),
      hasher: new BcryptHasher(),
      tokenProvider,
      captchaVerifier: { verify: async () => true },
    });

  it('deve permitir ao perfil FINANCEIRO lançar entrada manual, saída via OCR e consultar o resumo consolidado', async () => {
    const app = buildTestApp();
    const finToken = tokenProvider.sign({
      userId: 'fin-user-1',
      internalCode: 'CCB-010',
      fullName: 'Tesoureiro Carlos',
      role: 'FINANCEIRO',
    });

    // 1. Entrada manual
    const resEntrada = await request(app)
      .post('/api/finance/transactions')
      .set('Cookie', [`${SESSION_COOKIE_NAME}=${finToken}`])
      .send({
        type: 'ENTRADA',
        amount: 2000,
        transactionDate: '2026-12-08T10:00:00Z',
        description: 'Dízimos Culto de Domingo',
        category: 'Dízimos/Ofertas',
      });

    expect(resEntrada.status).toBe(201);
    expect(resEntrada.body.amount).toBe(2000);

    // 2. Saída com OCR automático
    const resSaidaOcr = await request(app)
      .post('/api/finance/transactions')
      .set('Cookie', [`${SESSION_COOKIE_NAME}=${finToken}`])
      .send({
        description: 'Manutenção Som',
        category: 'Infraestrutura',
        receiptPath: '/uploads/nota-som.pdf',
      });

    expect(resSaidaOcr.status).toBe(201);
    expect(resSaidaOcr.body.type).toBe('SAIDA');
    expect(resSaidaOcr.body.amount).toBe(420.5);
    expect(resSaidaOcr.body.ocrConfidence).toBe(0.95);

    // 3. Consulta do resumo financeiro
    const resSummary = await request(app)
      .get('/api/finance/summary')
      .set('Cookie', [`${SESSION_COOKIE_NAME}=${finToken}`]);

    expect(resSummary.status).toBe(200);
    expect(resSummary.body.totalEntradas).toBe(2000);
    expect(resSummary.body.totalSaidas).toBe(420.5);
    expect(resSummary.body.saldoAtual).toBe(1579.5);
    expect(resSummary.body.transactions).toHaveLength(2);
    expect(auditLogRepository.logs).toHaveLength(2);
  });

  it('deve bloquear com HTTP 403 qualquer tentativa de acesso por cargo não autorizado (ex: LOUVOR)', async () => {
    const app = buildTestApp();
    const louvorToken = tokenProvider.sign({
      userId: 'louvor-user-1',
      internalCode: 'CCB-011',
      fullName: 'Músico Lucas',
      role: 'LOUVOR',
    });

    const resPost = await request(app)
      .post('/api/finance/transactions')
      .set('Cookie', [`${SESSION_COOKIE_NAME}=${louvorToken}`])
      .send({
        type: 'ENTRADA',
        amount: 500,
        transactionDate: '2026-12-08',
        description: 'Teste indevido',
        category: 'Outros',
      });

    expect(resPost.status).toBe(403);

    const resGet = await request(app)
      .get('/api/finance/summary')
      .set('Cookie', [`${SESSION_COOKIE_NAME}=${louvorToken}`]);

    expect(resGet.status).toBe(403);
  });
});