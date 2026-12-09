import { Transaction } from '../../../domain/entities/Transaction';
import { ITransactionRepository } from '../../../domain/repositories/ITransactionRepository';
import { IUserRepository } from '../../../domain/repositories/IUserRepository';
import { SystemRole } from '../../../domain/entities/User';

export interface GetFinancialSummaryInput {
  requesterId: string;
  startDate?: Date;
  endDate?: Date;
}

export interface FinancialSummaryOutput {
  totalEntradas: number;
  totalSaidas: number;
  saldoAtual: number;
  transactions: Transaction[];
}

const ALLOWED_FINANCE_ROLES: SystemRole[] = ['FINANCEIRO', 'ADMIN', 'MASTER'];

// Evita imprecisões de ponto flutuante (ex: 1000.1 + 500.2 = 1500.3000000000002)
function roundCurrency(value: number): number {
  return Math.round(value * 100) / 100;
}

export class GetFinancialSummaryUseCase {
  constructor(
    private readonly userRepository: IUserRepository,
    private readonly transactionRepository: ITransactionRepository
  ) {}

  async execute(input: GetFinancialSummaryInput): Promise<FinancialSummaryOutput> {
    const requester = await this.userRepository.findById(input.requesterId);

    // Bloqueio RBAC fail-fast para cargos sem acesso ao financeiro
    if (
      !requester ||
      requester.status !== 'ACTIVE' ||
      !ALLOWED_FINANCE_ROLES.includes(requester.role)
    ) {
      throw new Error(
        'Acesso negado: apenas FINANCEIRO, ADMIN ou MASTER podem consultar o balanço financeiro.'
      );
    }

    const allTransactions = await this.transactionRepository.findAll();

    // Aplica filtro de período opcional
    const filtered = allTransactions.filter((tx) => {
      if (input.startDate && tx.transactionDate < input.startDate) {
        return false;
      }
      if (input.endDate && tx.transactionDate > input.endDate) {
        return false;
      }
      return true;
    });

    // Ordena da mais recente para a mais antiga
    const sorted = [...filtered].sort(
      (a, b) => b.transactionDate.getTime() - a.transactionDate.getTime()
    );

    let rawEntradas = 0;
    let rawSaidas = 0;

    for (const tx of sorted) {
      if (tx.type === 'ENTRADA') {
        rawEntradas += tx.amount;
      } else {
        rawSaidas += tx.amount;
      }
    }

    const totalEntradas = roundCurrency(rawEntradas);
    const totalSaidas = roundCurrency(rawSaidas);
    const saldoAtual = roundCurrency(totalEntradas - totalSaidas);

    return {
      totalEntradas,
      totalSaidas,
      saldoAtual,
      transactions: sorted,
    };
  }
}