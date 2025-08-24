/* eslint-disable @typescript-eslint/no-unsafe-member-access */
/* eslint-disable @typescript-eslint/no-require-imports */
/* eslint-disable @typescript-eslint/no-unsafe-argument */

import 'reflect-metadata';
import { Repository, DataSource } from 'typeorm';
import { AppDataSource } from '../database/data-source';
import {
  Account,
  ApiToken,
  Person,
  Card,
  Transaction,
} from '../database/entities';
import { container } from 'tsyringe';

export const TOKENS = {
  DataSource: Symbol.for('DataSource'),
  AccountRepository: Symbol.for('AccountRepository'),
  PersonRepository: Symbol.for('PersonRepository'),
  ApiTokenRepository: Symbol.for('ApiTokenRepository'),
  CardRepository: Symbol.for('CardRepository'),
  TransactionRepository: Symbol.for('TransactionRepository'),
  ApiTokenService: Symbol.for('ApiTokenService'),
  ComplianceProvider: Symbol.for('ComplianceProvider'),
  CreatePersonUseCase: Symbol.for('CreatePersonUseCase'),
  LoginPersonUseCase: Symbol.for('LoginPersonUseCase'),
  CreateAccountUseCase: Symbol.for('CreateAccountUseCase'),
  ListAccountsUseCase: Symbol.for('ListAccountsUseCase'),
  CreateCardUseCase: Symbol.for('CreateCardUseCase'),
  ListAccountCardsUseCase: Symbol.for('ListAccountCardsUseCase'),
  ListAllCardsUseCase: Symbol.for('ListAllCardsUseCase'),
  CreateTransactionUseCase: Symbol.for('CreateTransactionUseCase'),
  CreateInternalTransferUseCase: Symbol.for('CreateInternalTransferUseCase'),
  ListAccountTransactionsUseCase: Symbol.for('ListAccountTransactionsUseCase'),
  GetAccountBalanceUseCase: Symbol.for('GetAccountBalanceUseCase'),
  RevertTransactionUseCase: Symbol.for('RevertTransactionUseCase'),
} as const;

export function setupContainer(): void {
  container.register<DataSource>(TOKENS.DataSource, {
    useValue: AppDataSource,
  });

  container.register<Repository<Account>>(TOKENS.AccountRepository, {
    useFactory: () => AppDataSource.getRepository(Account),
  });

  container.register<Repository<Person>>(TOKENS.PersonRepository, {
    useFactory: () => AppDataSource.getRepository(Person),
  });

  container.register<Repository<ApiToken>>(TOKENS.ApiTokenRepository, {
    useFactory: () => AppDataSource.getRepository(ApiToken),
  });

  container.register<Repository<Card>>(TOKENS.CardRepository, {
    useFactory: () => AppDataSource.getRepository(Card),
  });

  container.register<Repository<Transaction>>(TOKENS.TransactionRepository, {
    useFactory: () => AppDataSource.getRepository(Transaction),
  });

  container.registerSingleton(
    TOKENS.ApiTokenService,
    require('../services/api-token.service').ApiTokenService,
  );

  container.registerSingleton(
    TOKENS.ComplianceProvider,
    require('../providers/compliance-api/compliance.provider')
      .ComplianceProvider,
  );

  container.registerSingleton(
    TOKENS.CreatePersonUseCase,
    require('../domains/person/use-cases/create-person.usecase')
      .CreatePersonUseCase,
  );

  container.registerSingleton(
    TOKENS.LoginPersonUseCase,
    require('../domains/person/use-cases/login-person.usecase')
      .LoginPersonUseCase,
  );

  container.registerSingleton(
    TOKENS.CreateAccountUseCase,
    require('../domains/account/use-cases/create-account.usecase')
      .CreateAccountUseCase,
  );

  container.registerSingleton(
    TOKENS.ListAccountsUseCase,
    require('../domains/account/use-cases/list-accounts.usecase')
      .ListAccountsUseCase,
  );

  container.registerSingleton(
    TOKENS.CreateCardUseCase,
    require('../domains/account/use-cases/create-card.usecase')
      .CreateCardUseCase,
  );

  container.registerSingleton(
    TOKENS.ListAccountCardsUseCase,
    require('../domains/account/use-cases/list-account-cards.usecase')
      .ListAccountCardsUseCase,
  );

  container.registerSingleton(
    TOKENS.ListAllCardsUseCase,
    require('../domains/account/use-cases/list-all-cards.usecase')
      .ListAllCardsUseCase,
  );

  container.registerSingleton(
    TOKENS.CreateTransactionUseCase,
    require('../domains/account/use-cases/create-transaction.usecase')
      .CreateTransactionUseCase,
  );

  container.registerSingleton(
    TOKENS.CreateInternalTransferUseCase,
    require('../domains/account/use-cases/create-internal-transfer.usecase')
      .CreateInternalTransferUseCase,
  );

  container.registerSingleton(
    TOKENS.ListAccountTransactionsUseCase,
    require('../domains/account/use-cases/list-account-transactions.usecase')
      .ListAccountTransactionsUseCase,
  );

  container.registerSingleton(
    TOKENS.GetAccountBalanceUseCase,
    require('../domains/account/use-cases/get-account-balance.usecase')
      .GetAccountBalanceUseCase,
  );

  container.registerSingleton(
    TOKENS.RevertTransactionUseCase,
    require('../domains/account/use-cases/revert-transaction.usecase')
      .RevertTransactionUseCase,
  );
}
