import 'reflect-metadata';
import { container } from 'tsyringe';
import { Account, Person } from '../../../database/entities';
import { Repository } from 'typeorm';
import { GetAccountBalanceUseCase } from './get-account-balance.usecase';
import { TOKENS } from '../../../test/container-test-setup';
import { AppError } from '../../../utils/errors';
import { faker } from '@faker-js/faker';

describe('Get Account Balance Use Case', () => {
  let getAccountBalanceUseCase: GetAccountBalanceUseCase;
  let accountRepository: Repository<Account>;
  let personRepository: Repository<Person>;

  let person1: Person;
  let person2: Person;
  let account1: Account;
  let account2: Account;

  beforeEach(async () => {
    getAccountBalanceUseCase = container.resolve(
      TOKENS.GetAccountBalanceUseCase,
    );
    accountRepository = container.resolve(TOKENS.AccountRepository);
    personRepository = container.resolve(TOKENS.PersonRepository);

    person1 = await personRepository.save({
      document: faker.number
        .int({ min: 10000000000, max: 99999999999 })
        .toString(),
      name: faker.person.fullName(),
      password: faker.internet.password(),
      isDeleted: false,
    });

    person2 = await personRepository.save({
      document: faker.number
        .int({ min: 10000000000, max: 99999999999 })
        .toString(),
      name: faker.person.fullName(),
      password: faker.internet.password(),
      isDeleted: false,
    });

    account1 = await accountRepository.save({
      branch: faker.number.int({ min: 100, max: 999 }).toString(),
      account: `${faker.number.int({ min: 1000000, max: 9999999 })}-${faker.number.int({ min: 1, max: 9 })}`,
      personId: person1.id,
      balance: 75000,
      isDeleted: false,
    });

    account2 = await accountRepository.save({
      branch: faker.number.int({ min: 100, max: 999 }).toString(),
      account: `${faker.number.int({ min: 1000000, max: 9999999 })}-${faker.number.int({ min: 1, max: 9 })}`,
      personId: person2.id,
      balance: 125050,
      isDeleted: false,
    });
  });

  describe('Success scenarios', () => {
    it('should return account balance converted from centavos to reais', async () => {
      const result = await getAccountBalanceUseCase.execute({
        accountId: account1.id,
        jwtPayload: { personId: person1.id, document: person1.document },
      });

      expect(result.balance).toBe(750.0);
    });

    it('should return correct balance for different account', async () => {
      const result = await getAccountBalanceUseCase.execute({
        accountId: account2.id,
        jwtPayload: { personId: person2.id, document: person2.document },
      });

      expect(result.balance).toBe(1250.5);
    });

    it('should return zero balance for account with zero balance', async () => {
      const account = await accountRepository.save({
        branch: faker.number.int({ min: 100, max: 999 }).toString(),
        account: `${faker.number.int({ min: 1000000, max: 9999999 })}-${faker.number.int({ min: 1, max: 9 })}`,
        personId: person1.id,
        balance: 0,
        isDeleted: false,
      });

      const result = await getAccountBalanceUseCase.execute({
        accountId: account.id,
        jwtPayload: { personId: person1.id, document: person1.document },
      });

      expect(result.balance).toBe(0.0);
    });

    it('should return negative balance when account is in debt', async () => {
      const account = await accountRepository.save({
        branch: faker.number.int({ min: 100, max: 999 }).toString(),
        account: `${faker.number.int({ min: 1000000, max: 9999999 })}-${faker.number.int({ min: 1, max: 9 })}`,
        personId: person1.id,
        balance: -50000,
        isDeleted: false,
      });

      const result = await getAccountBalanceUseCase.execute({
        accountId: account.id,
        jwtPayload: { personId: person1.id, document: person1.document },
      });

      expect(result.balance).toBe(-500.0);
    });

    it('should handle large balance amounts correctly', async () => {
      const account = await accountRepository.save({
        branch: faker.number.int({ min: 100, max: 999 }).toString(),
        account: `${faker.number.int({ min: 1000000, max: 9999999 })}-${faker.number.int({ min: 1, max: 9 })}`,
        personId: person1.id,
        balance: 999999999,
        isDeleted: false,
      });

      const result = await getAccountBalanceUseCase.execute({
        accountId: account.id,
        jwtPayload: { personId: person1.id, document: person1.document },
      });

      expect(result.balance).toBe(9999999.99);
    });
  });

  describe('Error scenarios', () => {
    it('should throw error when account is not found', async () => {
      await expect(
        getAccountBalanceUseCase.execute({
          accountId: faker.string.uuid(),
          jwtPayload: { personId: person1.id, document: person1.document },
        }),
      ).rejects.toThrow(new AppError('Account not found', 404));
    });

    it('should throw error when account does not belong to authenticated user', async () => {
      await expect(
        getAccountBalanceUseCase.execute({
          accountId: account1.id,
          jwtPayload: { personId: person2.id, document: person2.document },
        }),
      ).rejects.toThrow(new AppError('Account not found', 404));
    });

    it('should throw error when account is deleted', async () => {
      await accountRepository.update(account1.id, { isDeleted: true });

      await expect(
        getAccountBalanceUseCase.execute({
          accountId: account1.id,
          jwtPayload: { personId: person1.id, document: person1.document },
        }),
      ).rejects.toThrow(new AppError('Account not found', 404));
    });

    it('should not allow access to other person account even if it exists', async () => {
      await expect(
        getAccountBalanceUseCase.execute({
          accountId: account2.id,
          jwtPayload: { personId: person1.id, document: person1.document },
        }),
      ).rejects.toThrow(new AppError('Account not found', 404));
    });
  });
});
