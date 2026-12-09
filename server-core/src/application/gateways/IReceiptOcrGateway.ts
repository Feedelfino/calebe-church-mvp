import { TransactionType } from '../../domain/entities/Transaction';

export interface OcrExtractionResult {
  extractedDate: Date;
  extractedAmount: number;
  type: TransactionType;
  confidence: number;
}

export interface IReceiptOcrGateway {
  extractFromReceipt(receiptPath: string): Promise<OcrExtractionResult>;
}