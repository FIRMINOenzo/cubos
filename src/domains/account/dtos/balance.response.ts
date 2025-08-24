export class BalanceResponse {
  balance: number;

  constructor(balance: number) {
    this.balance = balance / 100;
  }
}
