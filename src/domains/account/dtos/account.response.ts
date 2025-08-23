import { Account } from '../../../database/entities';

export class AccountResponse {
  id: string;
  branch: string;
  account: string;
  createdAt: Date;
  updatedAt: Date;

  constructor(account: Account) {
    this.id = account.id;
    this.branch = account.branch;
    this.account = account.account;
    this.createdAt = account.createdAt;
    this.updatedAt = account.updatedAt;
  }
}
