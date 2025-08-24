import { TransactionResponse } from './transaction.response';
import { PaginationInfo } from './paginated-cards.response';

export class PaginatedTransactionsResponse {
  transactions: TransactionResponse[];
  pagination: PaginationInfo;

  constructor(
    transactions: TransactionResponse[],
    itemsPerPage: number,
    currentPage: number,
  ) {
    this.transactions = transactions;
    this.pagination = new PaginationInfo(itemsPerPage, currentPage);
  }
}
