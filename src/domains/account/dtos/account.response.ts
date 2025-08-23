// TODO: Add swagger decorators

import { Account } from 'src/database/entities';

export class AccountResponse {
  id: string;
  name: string;
  document: string;
  createdAt: Date;
  updatedAt: Date;

  constructor(account: Account) {
    this.id = account.id;
    this.name = account.name;
    this.document = account.document;
    this.createdAt = account.createdAt;
    this.updatedAt = account.updatedAt;
  }
}
