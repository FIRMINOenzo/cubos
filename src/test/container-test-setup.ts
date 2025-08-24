import 'reflect-metadata';
import { container } from 'tsyringe';
import { Repository, DataSource } from 'typeorm';
import {
  Account,
  ApiToken,
  Person,
  Card,
  Transaction,
} from '../database/entities';
import { ApiTokenService } from '../services/api-token.service';
import { ComplianceProvider } from '../providers/compliance-api/compliance.provider';
import { CreatePersonUseCase } from '../domains/person/use-cases/create-person.usecase';
import { LoginPersonUseCase } from '../domains/person/use-cases/login-person.usecase';
import { CreateAccountUseCase } from '../domains/account/use-cases/create-account.usecase';
import { ListAccountsUseCase } from '../domains/account/use-cases/list-accounts.usecase';
import { CreateCardUseCase } from '../domains/account/use-cases/create-card.usecase';
import { ListAccountCardsUseCase } from '../domains/account/use-cases/list-account-cards.usecase';
import { ListAllCardsUseCase } from '../domains/account/use-cases/list-all-cards.usecase';
import { CreateTransactionUseCase } from '../domains/account/use-cases/create-transaction.usecase';
import { CreateInternalTransferUseCase } from '../domains/account/use-cases/create-internal-transfer.usecase';
import { ListAccountTransactionsUseCase } from '../domains/account/use-cases/list-account-transactions.usecase';
import { GetAccountBalanceUseCase } from '../domains/account/use-cases/get-account-balance.usecase';
import { RevertTransactionUseCase } from '../domains/account/use-cases/revert-transaction.usecase';
import { testDataSource } from './setup';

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

export function setupTestContainer(): void {
  container.clearInstances();

  container.register<DataSource>(TOKENS.DataSource, {
    useValue: testDataSource,
  });

  container.register<Repository<Account>>(TOKENS.AccountRepository, {
    useFactory: () => testDataSource.getRepository(Account),
  });

  container.register<Repository<Person>>(TOKENS.PersonRepository, {
    useFactory: () => testDataSource.getRepository(Person),
  });

  container.register<Repository<ApiToken>>(TOKENS.ApiTokenRepository, {
    useFactory: () => testDataSource.getRepository(ApiToken),
  });

  container.register<Repository<Card>>(TOKENS.CardRepository, {
    useFactory: () => testDataSource.getRepository(Card),
  });

  container.register<Repository<Transaction>>(TOKENS.TransactionRepository, {
    useFactory: () => testDataSource.getRepository(Transaction),
  });

  container.registerSingleton<ApiTokenService>(
    TOKENS.ApiTokenService,
    ApiTokenService,
  );

  container.registerSingleton<ComplianceProvider>(
    TOKENS.ComplianceProvider,
    ComplianceProvider,
  );

  container.registerSingleton<CreatePersonUseCase>(
    TOKENS.CreatePersonUseCase,
    CreatePersonUseCase,
  );

  container.registerSingleton<LoginPersonUseCase>(
    TOKENS.LoginPersonUseCase,
    LoginPersonUseCase,
  );

  container.registerSingleton<CreateAccountUseCase>(
    TOKENS.CreateAccountUseCase,
    CreateAccountUseCase,
  );

  container.registerSingleton<ListAccountsUseCase>(
    TOKENS.ListAccountsUseCase,
    ListAccountsUseCase,
  );

  container.registerSingleton<CreateCardUseCase>(
    TOKENS.CreateCardUseCase,
    CreateCardUseCase,
  );

  container.registerSingleton<ListAccountCardsUseCase>(
    TOKENS.ListAccountCardsUseCase,
    ListAccountCardsUseCase,
  );

  container.registerSingleton<ListAllCardsUseCase>(
    TOKENS.ListAllCardsUseCase,
    ListAllCardsUseCase,
  );

  container.registerSingleton<CreateTransactionUseCase>(
    TOKENS.CreateTransactionUseCase,
    CreateTransactionUseCase,
  );

  container.registerSingleton<CreateInternalTransferUseCase>(
    TOKENS.CreateInternalTransferUseCase,
    CreateInternalTransferUseCase,
  );

  container.registerSingleton<ListAccountTransactionsUseCase>(
    TOKENS.ListAccountTransactionsUseCase,
    ListAccountTransactionsUseCase,
  );

  container.registerSingleton<GetAccountBalanceUseCase>(
    TOKENS.GetAccountBalanceUseCase,
    GetAccountBalanceUseCase,
  );

  container.registerSingleton<RevertTransactionUseCase>(
    TOKENS.RevertTransactionUseCase,
    RevertTransactionUseCase,
  );
}

export function clearTestContainer(): void {
  container.clearInstances();
}
