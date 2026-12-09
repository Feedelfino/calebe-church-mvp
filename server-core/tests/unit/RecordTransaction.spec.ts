import { RecordTransactionUseCase } from '../../src/application/use-cases/finance/RecordTransactionUseCase';
import { Transaction } from '../../src/domain/entities/Transaction';
import { ITransactionRepository } from '../../src/domain/repositories/ITransactionRepository';
import { IReceiptOcrGateway, OcrExtractionResult } from '../../src/application/gateways/IReceiptOcrGateway';
import { User, SystemRole } from '../../src/domain/entities/User';
import { Password } from '../../src/domain/value-objects/Password';
import { InMemoryUserRepository } from '../repositories/InMemoryUserRepository';
import { InMemoryAuditLogRepository } from '../repositories/InMemoryAuditLogRepository';

// Repositório em memória para isolar os testes unitários do PostgreSQL
class InMemoryTransactionRepository implements ITransactionRepository {
  public transactions: Transaction[] = [];

  async save(transaction: Transaction): Promise<void> {
    this.transactions.push(transaction);
  }

  async findAll(): Promise<Transaction[]> {
    return this.transactions;
  }
}

// Dublê (Stub) do microserviço Python/FastAPI para simular extração de comprovantes
class FakeReceiptOcrGateway implements IReceiptOcrGateway {
  public mockResult: OcrExtractionResult = {
    extractedDate: new Date('2026-12-08T10:00:00Z'),
    extractedAmount: 350.75,
    type: 'SAIDA',
    confidence: 0.96,
  };

  async extractFromReceipt(_receiptPath: string): Promise<OcrExtractionResult> {
    return this.mockResult;
  }
}

describe('Registro Financeiro Blindado (RecordTransactionUseCase)', () => {
  let userRepository: InMemoryUserRepository;
  let transactionRepository: InMemoryTransactionRepository;
  let auditLogRepository: InMemoryAuditLogRepository;
  let ocrGateway: FakeReceiptOcrGateway;
  let sut: RecordTransactionUseCase;

  const createActiveUser = async (id: string, role: SystemRole) => {
    const user = User.restore({
      id,
      internalCode: `CCB-${id}`,
      fullName: `Operador ${id}`,
      birthDate: new Date('1990-02-15'),
      email: `${id}@calebechurch.com`,
      password: Password.fromHash('hashed_secret'),
      role,
      status: 'ACTIVE',
    });
    await userRepository.save(user);
    return user;
  };

  beforeEach(() => {
    userRepository = new InMemoryUserRepository();
    transactionRepository = new InMemoryTransactionRepository();
    auditLogRepository = new InMemoryAuditLogRepository();
    ocrGateway = new FakeReceiptOcrGateway();

    sut = new RecordTransactionUseCase(
      userRepository,
      transactionRepository,
      auditLogRepository,
      ocrGateway
    );
  });

  it('deve registrar uma transação manual válida e gravar trilha de auditoria', async () => {
    await createActiveUser('fin-1', 'FINANCEIRO');

    const tx = await sut.execute({
      createdById: 'fin-1',
      type: 'ENTRADA',
      amount: 1250.0,
      transactionDate: new Date('2026-12-08'),
      description: 'Dízimos e Ofertas - Culto de Domingo',
      category: 'Dízimos/Ofertas',
    });

    expect(tx.id).toBeDefined();
    expect(tx.type).toBe('ENTRADA');
    expect(tx.amount).toBe(1250.0);
    expect(transactionRepository.transactions).toHaveLength(1);
    expect(auditLogRepository.logs).toHaveLength(1);
    expect(auditLogRepository.logs[0].action).toBe('TRANSACTION_CREATED');
  });

  it('deve extrair data, valor e tipo via OCR quando um comprovante for anexado sem valores manuais', async () => {
    await createActiveUser('admin-1', 'ADMIN');

    const tx = await sut.execute({
      createdById: 'admin-1',
      description: 'Pagamento de Energia Elétrica',
      category: 'Infraestrutura',
      receiptPath: '/uploads/comprovante-luz-dez.pdf',
    });

    expect(tx.type).toBe('SAIDA');
    expect(tx.amount).toBe(350.75);
    expect(tx.receiptPath).toBe('/uploads/comprovante-luz-dez.pdf');
    expect(tx.ocrConfidence).toBe(0.96);
  });

  it('deve bloquear lançamentos feitos por cargos sem permissão financeira (ex: LOUVOR, SECRETARIADO, OFICIAIS)', async () => {
    await createActiveUser('louvor-1', 'LOUVOR');

    await expect(
      sut.execute({
        createdById: 'louvor-1',
        type: 'SAIDA',
        amount: 100,
        transactionDate: new Date('2026-12-08'),
        description: 'Compra de cabos',
        category: 'Equipamentos',
      })
    ).rejects.toThrow('Acesso negado: apenas FINANCEIRO, ADMIN ou MASTER podem registrar transações.');
  });

  it('deve rejeitar transação com valor zero ou negativo', async () => {
    await createActiveUser('fin-1', 'FINANCEIRO');

    await expect(
      sut.execute({
        createdById: 'fin-1',
        type: 'ENTRADA',
        amount: -50,
        transactionDate: new Date('2026-12-08'),
        description: 'Lançamento inválido',
        category: 'Outros',
      })
    ).rejects.toThrow('O valor da transação deve ser maior que zero.');
  });

  it('deve rejeitar transação sem descrição ou categoria', async () => {
    await createActiveUser('master-1', 'MASTER');

    await expect(
      sut.execute({
        createdById: 'master-1',
        type: 'SAIDA',
        amount: 80,
        transactionDate: new Date('2026-12-08'),
        description: '   ',
        category: 'Manutenção',
      })
    ).rejects.toThrow('A descrição da transação é obrigatória.');
  });
});