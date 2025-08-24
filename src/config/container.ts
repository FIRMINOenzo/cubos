/* eslint-disable @typescript-eslint/no-unsafe-member-access */
/* eslint-disable @typescript-eslint/no-require-imports */
/* eslint-disable @typescript-eslint/no-unsafe-argument */

import 'reflect-metadata';
import { Repository } from 'typeorm';
import { AppDataSource } from '../database/data-source';
import { Account, ApiToken, Person, Card } from '../database/entities';
import { container } from 'tsyringe';

export const TOKENS = {
  AccountRepository: Symbol.for('AccountRepository'),
  PersonRepository: Symbol.for('PersonRepository'),
  ApiTokenRepository: Symbol.for('ApiTokenRepository'),
  CardRepository: Symbol.for('CardRepository'),
  ApiTokenService: Symbol.for('ApiTokenService'),
  ComplianceProvider: Symbol.for('ComplianceProvider'),
  CreatePersonUseCase: Symbol.for('CreatePersonUseCase'),
  LoginPersonUseCase: Symbol.for('LoginPersonUseCase'),
  CreateAccountUseCase: Symbol.for('CreateAccountUseCase'),
  ListAccountsUseCase: Symbol.for('ListAccountsUseCase'),
  CreateCardUseCase: Symbol.for('CreateCardUseCase'),
  ListAccountCardsUseCase: Symbol.for('ListAccountCardsUseCase'),
  ListAllCardsUseCase: Symbol.for('ListAllCardsUseCase'),
} as const;

export function setupContainer(): void {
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
}
