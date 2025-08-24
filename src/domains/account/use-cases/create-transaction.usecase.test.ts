import 'reflect-metadata';
import { container } from 'tsyringe';
import { Account, Person, Transaction } from '../../../database/entities';
import { Repository } from 'typeorm';
import { CreateTransactionRequest } from '../dtos/create-transaction.request';
import { CreateTransactionUseCase } from './create-transaction.usecase';
import { TOKENS } from '../../../test/container-test-setup';
import { AppError } from '../../../utils/errors';
import { faker } from '@faker-js/faker';

describe('Create Transaction Use Case', () => {
  let createTransactionUseCase: CreateTransactionUseCase;
  let accountRepository: Repository<Account>;
  let personRepository: Repository<Person>;
  let transactionRepository: Repository<Transaction>;

  let person: Person;
  let account: Account;

  beforeEach(async () => {
    createTransactionUseCase = container.resolve(
      TOKENS.CreateTransactionUseCase,
    );
    accountRepository = container.resolve(TOKENS.AccountRepository);
    personRepository = container.resolve(TOKENS.PersonRepository);
    transactionRepository = container.resolve(TOKENS.TransactionRepository);

    person = await personRepository.save({
      document: faker.number
        .int({ min: 10000000000, max: 99999999999 })
        .toString(),
      name: faker.person.fullName(),
      password: faker.internet.password(),
      isDeleted: false,
    });

    account = await accountRepository.save({
      branch: faker.number.int({ min: 100, max: 999 }).toString(),
      account: `${faker.number.int({ min: 1000000, max: 9999999 })}-${faker.number.int({ min: 1, max: 9 })}`,
      personId: person.id,
      balance: 50000,
      isDeleted: false,
    });
  });

  describe('Success scenarios', () => {
    it('should create credit transaction and update account balance', async () => {
      const request: CreateTransactionRequest = {
        value: 100.5,
        description: faker.lorem.sentence(),
      };

      const initialBalance = account.balance;

      const result = await createTransactionUseCase.execute({
        request,
        accountId: account.id,
        jwtPayload: {
          personId: person.id,
          document: person.document,
        },
      });

      expect(result).toBeDefined();
      expect(result.value).toBe(request.value);
      expect(result.description).toBe(request.description);

      const updatedAccount = await accountRepository.findOne({
        where: { id: account.id },
      });

      expect(updatedAccount!.balance).toBe(initialBalance + 10050);

      const savedTransaction = await transactionRepository.findOne({
        where: { id: result.id },
      });

      expect(savedTransaction).toBeDefined();
      expect(savedTransaction!.value).toBe(10050);
      expect(savedTransaction!.type).toBe('credit');
    });

    it('should create debit transaction and update account balance', async () => {
      const request: CreateTransactionRequest = {
        value: -50.75,
        description: faker.lorem.sentence(),
      };

      const initialBalance = account.balance;

      const result = await createTransactionUseCase.execute({
        request,
        accountId: account.id,
        jwtPayload: {
          personId: person.id,
          document: person.document,
        },
      });

      expect(result).toBeDefined();
      expect(result.value).toBe(request.value);
      expect(result.description).toBe(request.description);

      const updatedAccount = await accountRepository.findOne({
        where: { id: account.id },
      });

      expect(updatedAccount!.balance).toBe(initialBalance - 5075);

      const savedTransaction = await transactionRepository.findOne({
        where: { id: result.id },
      });

      expect(savedTransaction).toBeDefined();
      expect(savedTransaction!.value).toBe(-5075);
      expect(savedTransaction!.type).toBe('debit');
    });

    it('should allow debit transaction with exact balance', async () => {
      const request: CreateTransactionRequest = {
        value: -500.0,
        description: faker.lorem.sentence(),
      };

      const result = await createTransactionUseCase.execute({
        request,
        accountId: account.id,
        jwtPayload: {
          personId: person.id,
          document: person.document,
        },
      });

      expect(result).toBeDefined();

      const updatedAccount = await accountRepository.findOne({
        where: { id: account.id },
      });

      expect(updatedAccount!.balance).toBe(0);
    });
  });

  describe('Error scenarios', () => {
    it('should throw an error if account does not exist', async () => {
      const request: CreateTransactionRequest = {
        value: 100.0,
        description: faker.lorem.sentence(),
      };

      await expect(
        createTransactionUseCase.execute({
          request,
          accountId: faker.string.uuid(),
          jwtPayload: {
            personId: person.id,
            document: person.document,
          },
        }),
      ).rejects.toThrow(new AppError('Account not found', 404));
    });

    it('should throw an error if account belongs to different person', async () => {
      const anotherPerson = await personRepository.save({
        document: faker.number
          .int({ min: 10000000000, max: 99999999999 })
          .toString(),
        name: faker.person.fullName(),
        password: faker.internet.password(),
        isDeleted: false,
      });

      const request: CreateTransactionRequest = {
        value: 100.0,
        description: faker.lorem.sentence(),
      };

      await expect(
        createTransactionUseCase.execute({
          request,
          accountId: account.id,
          jwtPayload: {
            personId: anotherPerson.id,
            document: anotherPerson.document,
          },
        }),
      ).rejects.toThrow(new AppError('Account not found', 404));
    });

    it('should throw an error if debit transaction would result in negative balance', async () => {
      const request: CreateTransactionRequest = {
        value: -600.0,
        description: faker.lorem.sentence(),
      };

      await expect(
        createTransactionUseCase.execute({
          request,
          accountId: account.id,
          jwtPayload: {
            personId: person.id,
            document: person.document,
          },
        }),
      ).rejects.toThrow(new AppError('Insufficient balance', 400));
    });

    it('should throw an error if account is deleted', async () => {
      await accountRepository.update(account.id, { isDeleted: true });

      const request: CreateTransactionRequest = {
        value: 100.0,
        description: faker.lorem.sentence(),
      };

      await expect(
        createTransactionUseCase.execute({
          request,
          accountId: account.id,
          jwtPayload: {
            personId: person.id,
            document: person.document,
          },
        }),
      ).rejects.toThrow(new AppError('Account not found', 404));
    });
  });
});
