import { prisma } from '../prisma/prismaClient';
import { ITransactionRepository } from '../../../domain/repositories/ITransactionRepository';
import { Transaction, TransactionType } from '../../../domain/entities/Transaction';

export class PrismaTransactionRepository implements ITransactionRepository {
  async save(transaction: Transaction): Promise<void> {
    await prisma.transaction.create({
      data: {
        id: transaction.id,
        type: transaction.type,
        amount: transaction.amount,
        transactionDate: transaction.transactionDate,
        description: transaction.description,
        category: transaction.category,
        receiptPath: transaction.receiptPath ?? null,
        ocrConfidence: transaction.ocrConfidence ?? null,
        createdById: transaction.createdById,
        createdAt: transaction.createdAt,
      },
    });
  }

  async findAll(): Promise<Transaction[]> {
    const rows = await prisma.transaction.findMany({
      orderBy: { transactionDate: 'desc' },
    });

    return rows.map((row) =>
      Transaction.restore({
        id: row.id,
        type: row.type as TransactionType,
        amount: Number(row.amount),
        transactionDate: row.transactionDate,
        description: row.description,
        category: row.category,
        receiptPath: row.receiptPath ?? undefined,
        ocrConfidence: row.ocrConfidence ?? undefined,
        createdById: row.createdById,
        createdAt: row.createdAt,
      })
    );
  }
}