import { Request, Response } from 'express';
import { RecordTransactionUseCase } from '../../../application/use-cases/finance/RecordTransactionUseCase';
import { GetFinancialSummaryUseCase } from '../../../application/use-cases/finance/GetFinancialSummaryUseCase';

export class FinanceController {
  constructor(
    private readonly recordTransactionUseCase: RecordTransactionUseCase,
    private readonly getFinancialSummaryUseCase: GetFinancialSummaryUseCase
  ) {}

  async record(req: Request, res: Response): Promise<Response> {
    try {
      const createdById = req.user?.userId;
      if (!createdById) {
        return res.status(401).json({ error: 'Usuário não autenticado.' });
      }

      const { type, amount, transactionDate, description, category, receiptPath } = req.body;

      const transaction = await this.recordTransactionUseCase.execute({
        createdById,
        type,
        amount: amount !== undefined ? Number(amount) : undefined,
        transactionDate: transactionDate ? new Date(transactionDate) : undefined,
        description,
        category,
        receiptPath,
      });

      return res.status(201).json({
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
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Erro inesperado.';
      const status = message.startsWith('Acesso negado') ? 403 : 400;
      return res.status(status).json({ error: message });
    }
  }

  async summary(req: Request, res: Response): Promise<Response> {
    try {
      const requesterId = req.user?.userId;
      if (!requesterId) {
        return res.status(401).json({ error: 'Usuário não autenticado.' });
      }

      const { startDate, endDate } = req.query;

      const result = await this.getFinancialSummaryUseCase.execute({
        requesterId,
        startDate: typeof startDate === 'string' ? new Date(startDate) : undefined,
        endDate: typeof endDate === 'string' ? new Date(endDate) : undefined,
      });

      return res.status(200).json(result);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Erro inesperado.';
      const status = message.startsWith('Acesso negado') ? 403 : 400;
      return res.status(status).json({ error: message });
    }
  }
}