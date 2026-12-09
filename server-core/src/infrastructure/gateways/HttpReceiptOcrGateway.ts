import {
  IReceiptOcrGateway,
  OcrExtractionResult,
} from '../../application/gateways/IReceiptOcrGateway';
import { TransactionType } from '../../domain/entities/Transaction';

export class HttpReceiptOcrGateway implements IReceiptOcrGateway {
  constructor(private readonly analyticsBaseUrl: string) {}

  async extractFromReceipt(receiptPath: string): Promise<OcrExtractionResult> {
    const response = await fetch(`${this.analyticsBaseUrl}/internal/ocr`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ receipt_path: receiptPath }),
    });

    if (!response.ok) {
      throw new Error('Falha ao processar comprovante no microserviço analítico.');
    }

    const data = (await response.json()) as {
      extracted_date: string;
      extracted_amount: number;
      type: TransactionType;
      confidence: number;
    };

    return {
      extractedDate: new Date(data.extracted_date),
      extractedAmount: data.extracted_amount,
      type: data.type,
      confidence: data.confidence,
    };
  }
}