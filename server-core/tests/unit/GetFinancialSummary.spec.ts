import { GetFinancialSummaryUseCase } from '../../src/application/use-cases/finance/GetFinancialSummaryUseCase';
import { Transaction } from '../../src/domain/entities/Transaction';
import { ITransactionRepository } from '../../src/domain/repositories/ITransactionRepository';
import { User, SystemRole } from '../../src/domain/entities/User';
import { Password } from '../../src/domain/value-objects/Password';
import { InMemoryUserRepository } from '../repositories/InMemoryUserRepository';

class InMemoryTransactionRepository implements ITransactionRepository {
  public transactions: Transaction[] = [];

  async save(transaction: Transaction): Promise<void> {
    this.transactions.push(transaction);
  }

  async findAll(): Promise<Transaction[]> {
    return this.transactions;
  }
}

describe('Resumo e Extrato Financeiro (GetFinancialSummaryUseCase)', () => {
  let userRepository: InMemoryUserRepository;
  let transactionRepository: InMemoryTransactionRepository;
  let sut: GetFinancialSummaryUseCase;

  const createActiveUser = async (id: string, role: SystemRole) => {
    const user = User.restore({
      id,
      internalCode: `CCB-${id}`,
      fullName: `Usuário ${id}`,
      birthDate: new Date('1992-05-10'),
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
    sut = new GetFinancialSummaryUseCase(userRepository, transactionRepository);
  });

  it('deve calcular corretamente entradas, saídas e saldo atual sem erros de ponto flutuante', async () => {
    await createActiveUser('fin-1', 'FINANCEIRO');

    await transactionRepository.save(
      Transaction.create({
        type: 'ENTRADA',
        amount: 1000.1,
        transactionDate: new Date('2026-12-01'),
        description: 'Dízimos',
        category: 'Dízimos/Ofertas',
        createdById: 'fin-1',
      })
    );

    await transactionRepository.save(
      Transaction.create({
        type: 'ENTRADA',
        amount: 500.2,
        transactionDate: new Date('2026-12-05'),
        description: 'Oferta Missionária',
        category: 'Missões',
        createdById: 'fin-1',
      })
    );

    await transactionRepository.save(
      Transaction.create({
        type: 'SAIDA',
        amount: 350.05,
        transactionDate: new Date('2026-12-07'),
        description: 'Conta de Água',
        category: 'Infraestrutura',
        receiptPath: '/uploads/agua.pdf',
        ocrConfidence: 0.98,
        createdById: 'fin-1',
      })
    );

    const summary = await sut.execute({ requesterId: 'fin-1' });

    expect(summary.totalEntradas).toBe(1500.3);
    expect(summary.totalSaidas).toBe(350.05);
    expect(summary.saldoAtual).toBe(1150.25);
    expect(summary.transactions).toHaveLength(3);
    // Mais recente primeiro
    expect(summary.transactions[0].description).toBe('Conta de Água');
  });

  it('deve filtrar transações quando um período (startDate e endDate) for informado', async () => {
    await createActiveUser('admin-1', 'ADMIN');

    await transactionRepository.save(
      Transaction.create({
        type: 'ENTRADA',
        amount: 800,
        transactionDate: new Date('2026-11-20T12:00:00Z'),
        description: 'Entrada Novembro',
        category: 'Dízimos/Ofertas',
        createdById: 'admin-1',
      })
    );

    await transactionRepository.save(
      Transaction.create({
        type: 'ENTRADA',
        amount: 400,
        transactionDate: new Date('2026-12-10T12:00:00Z'),
        description: 'Entrada Dezembro',
        category: 'Dízimos/Ofertas',
        createdById: 'admin-1',
      })
    );

    const summary = await sut.execute({
      requesterId: 'admin-1',
      startDate: new Date('2026-12-01T00:00:00Z'),
      endDate: new Date('2026-12-31T23:59:59Z'),
    });

    expect(summary.totalEntradas).toBe(400);
    expect(summary.saldoAtual).toBe(400);
    expect(summary.transactions).toHaveLength(1);
    expect(summary.transactions[0].description).toBe('Entrada Dezembro');
  });

  it('deve bloquear consulta financeira por cargos não autorizados (ex: SECRETARIADO)', async () => {
    await createActiveUser('sec-1', 'SECRETARIADO');

    await expect(sut.execute({ requesterId: 'sec-1' })).rejects.toThrow(
      'Acesso negado: apenas FINANCEIRO, ADMIN ou MASTER podem consultar o balanço financeiro.'
    );
  });
});