import { Transaction, TransactionType } from '../../../domain/entities/Transaction';
import { ITransactionRepository } from '../../../domain/repositories/ITransactionRepository';
import { IUserRepository } from '../../../domain/repositories/IUserRepository';
import { IAuditLogRepository } from '../../../domain/repositories/IAuditLogRepository';
import { IReceiptOcrGateway } from '../../gateways/IReceiptOcrGateway';
import { SystemRole } from '../../../domain/entities/User';

export interface RecordTransactionInput {
  createdById: string;
  type?: TransactionType;
  amount?: number;
  transactionDate?: Date;
  description: string;
  category: string;
  receiptPath?: string;
}

const ALLOWED_FINANCE_ROLES: SystemRole[] = ['FINANCEIRO', 'ADMIN', 'MASTER'];

export class RecordTransactionUseCase {
  constructor(
    private readonly userRepository: IUserRepository,
    private readonly transactionRepository: ITransactionRepository,
    private readonly auditLogRepository: IAuditLogRepository,
    private readonly ocrGateway: IReceiptOcrGateway
  ) {}

  async execute(input: RecordTransactionInput): Promise<Transaction> {
    const operator = await this.userRepository.findById(input.createdById);

    // Bloqueio RBAC fail-fast antes de processar OCR ou persistir dados
    if (
      !operator ||
      operator.status !== 'ACTIVE' ||
      !ALLOWED_FINANCE_ROLES.includes(operator.role)
    ) {
      throw new Error(
        'Acesso negado: apenas FINANCEIRO, ADMIN ou MASTER podem registrar transações.'
      );
    }

    let resolvedType = input.type;
    let resolvedAmount = input.amount;
    let resolvedDate = input.transactionDate;
    let ocrConfidence: number | undefined;

    // Se houver comprovante anexado, consulta o microserviço Python para preencher campos ausentes
    if (input.receiptPath) {
      const ocrData = await this.ocrGateway.extractFromReceipt(input.receiptPath);
      resolvedType = resolvedType ?? ocrData.type;
      resolvedAmount = resolvedAmount ?? ocrData.extractedAmount;
      resolvedDate = resolvedDate ?? ocrData.extractedDate;
      ocrConfidence = ocrData.confidence;
    }

    const transaction = Transaction.create({
      type: resolvedType as TransactionType,
      amount: resolvedAmount as number,
      transactionDate: resolvedDate as Date,
      description: input.description,
      category: input.category,
      receiptPath: input.receiptPath,
      ocrConfidence,
      createdById: operator.id!,
    });

    await this.transactionRepository.save(transaction);

    // Registra trilha de auditoria financeira obrigatória
    await this.auditLogRepository.register({
      action: 'TRANSACTION_CREATED',
      details: `[${transaction.type}] R$ ${transaction.amount.toFixed(2)} - ${transaction.category} (${transaction.description}) por ${operator.internalCode ?? operator.fullName}`,
      userId: operator.id!,
    });

    return transaction;
  }
}