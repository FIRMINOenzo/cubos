import 'reflect-metadata';
import { container } from 'tsyringe';
import { Repository } from 'typeorm';
import { Account, ApiToken } from '../database/entities';
import { ApiTokenService } from '../services/api-token.service';
import { ComplianceProvider } from '../providers/compliance-api/compliance.provider';
import { CreateAccountUseCase } from '../domains/account/use-cases/create-account.usecase';
import { LoginAccountUseCase } from '../domains/account/use-cases/login-account.usecase';
import { testDataSource } from './setup';

export const TOKENS = {
  AccountRepository: Symbol.for('AccountRepository'),
  ApiTokenRepository: Symbol.for('ApiTokenRepository'),
  ApiTokenService: Symbol.for('ApiTokenService'),
  ComplianceProvider: Symbol.for('ComplianceProvider'),
  CreateAccountUseCase: Symbol.for('CreateAccountUseCase'),
  LoginAccountUseCase: Symbol.for('LoginAccountUseCase'),
} as const;

export function setupTestContainer(): void {
  container.clearInstances();

  container.register<Repository<Account>>(TOKENS.AccountRepository, {
    useFactory: () => testDataSource.getRepository(Account),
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

  container.registerSingleton<CreateAccountUseCase>(
    TOKENS.CreateAccountUseCase,
    CreateAccountUseCase,
  );

  container.registerSingleton<LoginAccountUseCase>(
    TOKENS.LoginAccountUseCase,
    LoginAccountUseCase,
  );
}

export function clearTestContainer(): void {
  container.clearInstances();
}
