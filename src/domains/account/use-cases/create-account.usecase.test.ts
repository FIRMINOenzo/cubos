import 'reflect-metadata';
import { container } from 'tsyringe';
import { Account, Person } from '../../../database/entities';
import { Repository } from 'typeorm';
import { CreateAccountRequest } from '../dtos/create-account.request';
import { CreateAccountUseCase } from './create-account.usecase';
import { TOKENS } from '../../../test/container-test-setup';
import { AppError } from '../../../utils/errors';
import { faker } from '@faker-js/faker';

describe('Create Account Use Case', () => {
  let createAccountUseCase: CreateAccountUseCase;
  let accountRepository: Repository<Account>;
  let personRepository: Repository<Person>;

  let person: Person;

  beforeEach(async () => {
    createAccountUseCase = container.resolve(TOKENS.CreateAccountUseCase);
    accountRepository = container.resolve(TOKENS.AccountRepository);
    personRepository = container.resolve(TOKENS.PersonRepository);

    person = await personRepository.save({
      document: faker.number
        .int({ min: 10000000000, max: 99999999999 })
        .toString(),
      name: faker.person.fullName(),
      password: faker.internet.password(),
      isDeleted: false,
    });
  });

  describe('Success scenarios', () => {
    it('should create account with valid account number', async () => {
      const request: CreateAccountRequest = {
        branch: faker.number.int({ min: 100, max: 999 }).toString(),
        account: `${faker.number.int({ min: 1000000, max: 9999999 })}-${faker.number.int({ min: 1, max: 9 })}`,
      };

      const result = await createAccountUseCase.execute({
        request,
        jwtPayload: {
          personId: person.id,
          document: person.document,
        },
      });

      expect(result).toBeDefined();
      expect(result.account).toBe(request.account);
      expect(result.branch).toBe(request.branch);

      const savedAccount = await accountRepository.findOne({
        where: {
          account: request.account,
          branch: request.branch,
          personId: person.id,
        },
      });

      expect(savedAccount).toBeDefined();
    });

    it('should allow to create more than 1 account for the same person', async () => {
      const request1: CreateAccountRequest = {
        branch: faker.number.int({ min: 100, max: 999 }).toString(),
        account: `${faker.number.int({ min: 1000000, max: 9999999 })}-${faker.number.int({ min: 1, max: 9 })}`,
      };

      const request2: CreateAccountRequest = {
        branch: faker.number.int({ min: 100, max: 999 }).toString(),
        account: `${faker.number.int({ min: 1000000, max: 9999999 })}-${faker.number.int({ min: 1, max: 9 })}`,
      };

      const [account1, account2] = await Promise.all([
        createAccountUseCase.execute({
          request: request1,
          jwtPayload: {
            personId: person.id,
            document: person.document,
          },
        }),
        createAccountUseCase.execute({
          request: request2,
          jwtPayload: {
            personId: person.id,
            document: person.document,
          },
        }),
      ]);

      expect(account1).toBeDefined();
      expect(account2).toBeDefined();

      const savedAccount1 = await accountRepository.findOne({
        where: {
          account: request1.account,
          branch: request1.branch,
          personId: person.id,
        },
      });

      const savedAccount2 = await accountRepository.findOne({
        where: {
          account: request2.account,
          branch: request2.branch,
          personId: person.id,
        },
      });

      expect(savedAccount1).toBeDefined();
      expect(savedAccount2).toBeDefined();
    });
  });

  describe('Error scenarios', () => {
    it('should throw an error if the account number is already in use', async () => {
      const request: CreateAccountRequest = {
        branch: faker.number.int({ min: 100, max: 999 }).toString(),
        account: `${faker.number.int({ min: 1000000, max: 9999999 })}-${faker.number.int({ min: 1, max: 9 })}`,
      };

      await createAccountUseCase.execute({
        request,
        jwtPayload: {
          personId: person.id,
          document: person.document,
        },
      });

      await expect(
        createAccountUseCase.execute({
          request,
          jwtPayload: {
            personId: person.id,
            document: person.document,
          },
        }),
      ).rejects.toThrow(new AppError('Account number must be unique', 400));
    });
  });
});
