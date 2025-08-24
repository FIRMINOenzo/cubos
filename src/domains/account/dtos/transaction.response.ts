import { Transaction } from '../../../database/entities';

export class TransactionResponse {
  id: string;
  value: number;
  description: string;
  createdAt: Date;
  updatedAt: Date;

  constructor(transaction: Transaction) {
    this.id = transaction.id;
    this.value = transaction.value / 100;
    this.description = transaction.description;
    this.createdAt = transaction.createdAt;
    this.updatedAt = transaction.updatedAt;
  }
}
