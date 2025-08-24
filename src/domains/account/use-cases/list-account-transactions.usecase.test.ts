import 'reflect-metadata';
import { container } from 'tsyringe';
import {
  Account,
  Person,
  Transaction,
  TransactionType,
} from '../../../database/entities';
import { Repository } from 'typeorm';
import { ListAccountTransactionsUseCase } from './list-account-transactions.usecase';
import { ListTransactionsRequest } from '../dtos';
import { TOKENS } from '../../../test/container-test-setup';
import { AppError } from '../../../utils/errors';
import { faker } from '@faker-js/faker';

describe('List Account Transactions Use Case', () => {
  let listAccountTransactionsUseCase: ListAccountTransactionsUseCase;
  let accountRepository: Repository<Account>;
  let personRepository: Repository<Person>;
  let transactionRepository: Repository<Transaction>;

  let person1: Person;
  let person2: Person;
  let account1: Account;
  let account2: Account;

  beforeEach(async () => {
    listAccountTransactionsUseCase = container.resolve(
      TOKENS.ListAccountTransactionsUseCase,
    );
    accountRepository = container.resolve(TOKENS.AccountRepository);
    personRepository = container.resolve(TOKENS.PersonRepository);
    transactionRepository = container.resolve(TOKENS.TransactionRepository);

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
      balance: 50000,
      isDeleted: false,
    });

    account2 = await accountRepository.save({
      branch: faker.number.int({ min: 100, max: 999 }).toString(),
      account: `${faker.number.int({ min: 1000000, max: 9999999 })}-${faker.number.int({ min: 1, max: 9 })}`,
      personId: person2.id,
      balance: 50000,
      isDeleted: false,
    });
  });

  describe('Success scenarios', () => {
    it('should list transactions without filters (default pagination)', async () => {
      await transactionRepository.save({
        value: 10000,
        description: faker.lorem.sentence(),
        type: TransactionType.CREDIT,
        accountId: account1.id,
      });

      await transactionRepository.save({
        value: -5000,
        description: faker.lorem.sentence(),
        type: TransactionType.DEBIT,
        accountId: account1.id,
      });

      const request: ListTransactionsRequest = {
        itemsPerPage: 10,
        currentPage: 1,
      };

      const result = await listAccountTransactionsUseCase.execute({
        request,
        accountId: account1.id,
        jwtPayload: { personId: person1.id, document: person1.document },
      });

      expect(result.transactions).toHaveLength(2);
      expect(result.pagination.itemsPerPage).toBe(10);
      expect(result.pagination.currentPage).toBe(1);
      expect(result.transactions[0].value).toBe(-50);
      expect(result.transactions[1].value).toBe(100);
    });

    it('should list transactions with custom pagination', async () => {
      for (let i = 0; i < 15; i++) {
        await transactionRepository.save({
          value: 1000 + i,
          description: faker.lorem.sentence(),
          type: TransactionType.CREDIT,
          accountId: account1.id,
        });
      }

      const request: ListTransactionsRequest = {
        itemsPerPage: 5,
        currentPage: 2,
      };

      const result = await listAccountTransactionsUseCase.execute({
        request,
        accountId: account1.id,
        jwtPayload: { personId: person1.id, document: person1.document },
      });

      expect(result.transactions).toHaveLength(5);
      expect(result.pagination.itemsPerPage).toBe(5);
      expect(result.pagination.currentPage).toBe(2);
    });

    it('should list only credit transactions when type filter is applied', async () => {
      await transactionRepository.save({
        value: 10000,
        description: faker.lorem.sentence(),
        type: TransactionType.CREDIT,
        accountId: account1.id,
      });

      await transactionRepository.save({
        value: -5000,
        description: faker.lorem.sentence(),
        type: TransactionType.DEBIT,
        accountId: account1.id,
      });

      await transactionRepository.save({
        value: 15000,
        description: faker.lorem.sentence(),
        type: TransactionType.CREDIT,
        accountId: account1.id,
      });

      const request: ListTransactionsRequest = {
        itemsPerPage: 10,
        currentPage: 1,
        type: TransactionType.CREDIT,
      };

      const result = await listAccountTransactionsUseCase.execute({
        request,
        accountId: account1.id,
        jwtPayload: { personId: person1.id, document: person1.document },
      });

      expect(result.transactions).toHaveLength(2);
      expect(result.transactions.every((t) => t.value > 0)).toBe(true);
    });

    it('should list only debit transactions when type filter is applied', async () => {
      await transactionRepository.save({
        value: 10000,
        description: faker.lorem.sentence(),
        type: TransactionType.CREDIT,
        accountId: account1.id,
      });

      await transactionRepository.save({
        value: -5000,
        description: faker.lorem.sentence(),
        type: TransactionType.DEBIT,
        accountId: account1.id,
      });

      await transactionRepository.save({
        value: -7500,
        description: faker.lorem.sentence(),
        type: TransactionType.DEBIT,
        accountId: account1.id,
      });

      const request: ListTransactionsRequest = {
        itemsPerPage: 10,
        currentPage: 1,
        type: TransactionType.DEBIT,
      };

      const result = await listAccountTransactionsUseCase.execute({
        request,
        accountId: account1.id,
        jwtPayload: { personId: person1.id, document: person1.document },
      });

      expect(result.transactions).toHaveLength(2);
      expect(result.transactions.every((t) => t.value < 0)).toBe(true);
    });

    it('should return empty array when no transactions exist', async () => {
      const request: ListTransactionsRequest = {
        itemsPerPage: 10,
        currentPage: 1,
      };

      const result = await listAccountTransactionsUseCase.execute({
        request,
        accountId: account1.id,
        jwtPayload: { personId: person1.id, document: person1.document },
      });

      expect(result.transactions).toHaveLength(0);
      expect(result.pagination.itemsPerPage).toBe(10);
      expect(result.pagination.currentPage).toBe(1);
    });

    it('should return transactions in descending order by creation date', async () => {
      await transactionRepository.save({
        value: 10000,
        description: 'First transaction',
        type: TransactionType.CREDIT,
        accountId: account1.id,
      });

      await new Promise((resolve) => setTimeout(resolve, 10));

      await transactionRepository.save({
        value: 15000,
        description: 'Second transaction',
        type: TransactionType.CREDIT,
        accountId: account1.id,
      });

      const request: ListTransactionsRequest = {
        itemsPerPage: 10,
        currentPage: 1,
      };

      const result = await listAccountTransactionsUseCase.execute({
        request,
        accountId: account1.id,
        jwtPayload: { personId: person1.id, document: person1.document },
      });

      expect(result.transactions).toHaveLength(2);
      expect(result.transactions[0].description).toBe('Second transaction');
      expect(result.transactions[1].description).toBe('First transaction');
    });

    it('should not return transactions from other accounts', async () => {
      await transactionRepository.save({
        value: 10000,
        description: faker.lorem.sentence(),
        type: TransactionType.CREDIT,
        accountId: account1.id,
      });

      await transactionRepository.save({
        value: 15000,
        description: faker.lorem.sentence(),
        type: TransactionType.CREDIT,
        accountId: account2.id,
      });

      const request: ListTransactionsRequest = {
        itemsPerPage: 10,
        currentPage: 1,
      };

      const result = await listAccountTransactionsUseCase.execute({
        request,
        accountId: account1.id,
        jwtPayload: { personId: person1.id, document: person1.document },
      });

      expect(result.transactions).toHaveLength(1);
      expect(result.transactions[0].value).toBe(100);
    });
  });

  describe('Error scenarios', () => {
    it('should throw error when account is not found', async () => {
      const request: ListTransactionsRequest = {
        itemsPerPage: 10,
        currentPage: 1,
      };

      await expect(
        listAccountTransactionsUseCase.execute({
          request,
          accountId: faker.string.uuid(),
          jwtPayload: { personId: person1.id, document: person1.document },
        }),
      ).rejects.toThrow(new AppError('Account not found', 404));
    });

    it('should throw error when account does not belong to authenticated user', async () => {
      const request: ListTransactionsRequest = {
        itemsPerPage: 10,
        currentPage: 1,
      };

      await expect(
        listAccountTransactionsUseCase.execute({
          request,
          accountId: account1.id,
          jwtPayload: { personId: person2.id, document: person2.document },
        }),
      ).rejects.toThrow(new AppError('Account not found', 404));
    });

    it('should throw error when account is deleted', async () => {
      await accountRepository.update(account1.id, { isDeleted: true });

      const request: ListTransactionsRequest = {
        itemsPerPage: 10,
        currentPage: 1,
      };

      await expect(
        listAccountTransactionsUseCase.execute({
          request,
          accountId: account1.id,
          jwtPayload: { personId: person1.id, document: person1.document },
        }),
      ).rejects.toThrow(new AppError('Account not found', 404));
    });
  });
});
