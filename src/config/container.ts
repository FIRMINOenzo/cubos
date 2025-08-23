/* eslint-disable @typescript-eslint/no-unsafe-member-access */
/* eslint-disable @typescript-eslint/no-require-imports */
/* eslint-disable @typescript-eslint/no-unsafe-argument */

import 'reflect-metadata';
import { Repository } from 'typeorm';
import { AppDataSource } from '../database/data-source';
import { Account, ApiToken } from '../database/entities';
import { container } from 'tsyringe';

export const TOKENS = {
  AccountRepository: Symbol.for('AccountRepository'),
  ApiTokenRepository: Symbol.for('ApiTokenRepository'),
  ApiTokenService: Symbol.for('ApiTokenService'),
  ComplianceProvider: Symbol.for('ComplianceProvider'),
  CreateAccountUseCase: Symbol.for('CreateAccountUseCase'),
  LoginAccountUseCase: Symbol.for('LoginAccountUseCase'),
} as const;

export function setupContainer(): void {
  container.register<Repository<Account>>(TOKENS.AccountRepository, {
    useFactory: () => AppDataSource.getRepository(Account),
  });

  container.register<Repository<ApiToken>>(TOKENS.ApiTokenRepository, {
    useFactory: () => AppDataSource.getRepository(ApiToken),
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
    TOKENS.CreateAccountUseCase,
    require('../domains/account/use-cases/create-account.usecase')
      .CreateAccountUseCase,
  );

  container.registerSingleton(
    TOKENS.LoginAccountUseCase,
    require('../domains/account/use-cases/login-account.usecase')
      .LoginAccountUseCase,
  );
}
