import 'reflect-metadata';
import { container } from 'tsyringe';
import { Repository } from 'typeorm';
import { AppDataSource } from '../database/data-source';
import { Account } from '../database/entities';
import { ComplianceProvider } from '../providers/compliance-api/compliance.provider';
import { CreateAccountUseCase } from '../domains/account/use-cases/create-account.usecase';
import { LoginAccountUseCase } from '../domains/account/use-cases/login-account.usecase';
import { ApiTokenService } from '../services/api-token.service';

export const TOKENS = {
  AccountRepository: Symbol.for('AccountRepository'),
  ApiTokenService: Symbol.for('ApiTokenService'),
  ComplianceProvider: Symbol.for('ComplianceProvider'),
  CreateAccountUseCase: Symbol.for('CreateAccountUseCase'),
  LoginAccountUseCase: Symbol.for('LoginAccountUseCase'),
} as const;

export function setupContainer(): void {
  container.register<Repository<Account>>(TOKENS.AccountRepository, {
    useFactory: () => AppDataSource.getRepository(Account),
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
