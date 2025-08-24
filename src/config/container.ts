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
import { TOKENS } from './tokens';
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

export { TOKENS };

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

  container.registerSingleton(TOKENS.ApiTokenService, ApiTokenService);

  container.registerSingleton(TOKENS.ComplianceProvider, ComplianceProvider);

  container.registerSingleton(TOKENS.CreatePersonUseCase, CreatePersonUseCase);

  container.registerSingleton(TOKENS.LoginPersonUseCase, LoginPersonUseCase);

  container.registerSingleton(
    TOKENS.CreateAccountUseCase,
    CreateAccountUseCase,
  );

  container.registerSingleton(TOKENS.ListAccountsUseCase, ListAccountsUseCase);

  container.registerSingleton(TOKENS.CreateCardUseCase, CreateCardUseCase);

  container.registerSingleton(
    TOKENS.ListAccountCardsUseCase,
    ListAccountCardsUseCase,
  );

  container.registerSingleton(TOKENS.ListAllCardsUseCase, ListAllCardsUseCase);

  container.registerSingleton(
    TOKENS.CreateTransactionUseCase,
    CreateTransactionUseCase,
  );

  container.registerSingleton(
    TOKENS.CreateInternalTransferUseCase,
    CreateInternalTransferUseCase,
  );

  container.registerSingleton(
    TOKENS.ListAccountTransactionsUseCase,
    ListAccountTransactionsUseCase,
  );

  container.registerSingleton(
    TOKENS.GetAccountBalanceUseCase,
    GetAccountBalanceUseCase,
  );

  container.registerSingleton(
    TOKENS.RevertTransactionUseCase,
    RevertTransactionUseCase,
  );
}
