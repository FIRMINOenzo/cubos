import 'reflect-metadata';
import { container } from 'tsyringe';
import { Repository } from 'typeorm';
import { Account, ApiToken, Person } from '../database/entities';
import { ApiTokenService } from '../services/api-token.service';
import { ComplianceProvider } from '../providers/compliance-api/compliance.provider';
import { CreatePersonUseCase } from '../domains/person/use-cases/create-person.usecase';
import { LoginPersonUseCase } from '../domains/person/use-cases/login-person.usecase';
import { CreateAccountUseCase } from '../domains/account/use-cases/create-account.usecase';
import { ListAccountsUseCase } from '../domains/account/use-cases/list-accounts.usecase';
import { testDataSource } from './setup';

export const TOKENS = {
  AccountRepository: Symbol.for('AccountRepository'),
  PersonRepository: Symbol.for('PersonRepository'),
  ApiTokenRepository: Symbol.for('ApiTokenRepository'),
  ApiTokenService: Symbol.for('ApiTokenService'),
  ComplianceProvider: Symbol.for('ComplianceProvider'),
  CreatePersonUseCase: Symbol.for('CreatePersonUseCase'),
  LoginPersonUseCase: Symbol.for('LoginPersonUseCase'),
  CreateAccountUseCase: Symbol.for('CreateAccountUseCase'),
  ListAccountsUseCase: Symbol.for('ListAccountsUseCase'),
} as const;

export function setupTestContainer(): void {
  container.clearInstances();

  container.register<Repository<Account>>(TOKENS.AccountRepository, {
    useFactory: () => testDataSource.getRepository(Account),
  });

  container.register<Repository<Person>>(TOKENS.PersonRepository, {
    useFactory: () => testDataSource.getRepository(Person),
  });

  container.register<Repository<ApiToken>>(TOKENS.ApiTokenRepository, {
    useFactory: () => testDataSource.getRepository(ApiToken),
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
}

export function clearTestContainer(): void {
  container.clearInstances();
}
