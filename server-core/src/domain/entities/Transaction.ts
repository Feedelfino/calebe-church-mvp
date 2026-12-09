import { randomUUID } from 'crypto';

export type TransactionType = 'ENTRADA' | 'SAIDA';

export interface TransactionProps {
  id?: string;
  type: TransactionType;
  amount: number;
  transactionDate: Date;
  description: string;
  category: string;
  receiptPath?: string;
  ocrConfidence?: number;
  createdById: string;
  createdAt?: Date;
}

export class Transaction {
  public readonly id: string;
  public readonly type: TransactionType;
  public readonly amount: number;
  public readonly transactionDate: Date;
  public readonly description: string;
  public readonly category: string;
  public readonly receiptPath?: string;
  public readonly ocrConfidence?: number;
  public readonly createdById: string;
  public readonly createdAt: Date;

  private constructor(props: TransactionProps) {
    this.id = props.id ?? randomUUID();
    this.type = props.type;
    this.amount = props.amount;
    this.transactionDate = props.transactionDate;
    this.description = props.description;
    this.category = props.category;
    this.receiptPath = props.receiptPath;
    this.ocrConfidence = props.ocrConfidence;
    this.createdById = props.createdById;
    this.createdAt = props.createdAt ?? new Date();
  }

  public static create(props: Omit<TransactionProps, 'id' | 'createdAt'>): Transaction {
    if (props.type !== 'ENTRADA' && props.type !== 'SAIDA') {
      throw new Error('O tipo da transação deve ser ENTRADA ou SAIDA.');
    }

    if (typeof props.amount !== 'number' || Number.isNaN(props.amount) || props.amount <= 0) {
      throw new Error('O valor da transação deve ser maior que zero.');
    }

    if (!props.description || props.description.trim().length === 0) {
      throw new Error('A descrição da transação é obrigatória.');
    }

    if (!props.category || props.category.trim().length === 0) {
      throw new Error('A categoria da transação é obrigatória.');
    }

    if (!(props.transactionDate instanceof Date) || Number.isNaN(props.transactionDate.getTime())) {
      throw new Error('A data da transação é inválida.');
    }

    return new Transaction({
      ...props,
      description: props.description.trim(),
      category: props.category.trim(),
    });
  }

  public static restore(props: TransactionProps): Transaction {
    return new Transaction(props);
  }
}