import 'reflect-metadata';
import { container } from 'tsyringe';
import {
  Account,
  Person,
  Transaction,
  TransactionType,
} from '../../../database/entities';
import { Repository } from 'typeorm';
import { RevertTransactionUseCase } from './revert-transaction.usecase';
import { CreateTransactionUseCase } from './create-transaction.usecase';
import { CreateInternalTransferUseCase } from './create-internal-transfer.usecase';
import { CreateTransactionRequest } from '../dtos/create-transaction.request';
import { CreateInternalTransferRequest } from '../dtos/create-internal-transfer.request';
import { TOKENS } from '../../../test/container-test-setup';
import { AppError } from '../../../utils/errors';
import { faker } from '@faker-js/faker';

describe('Revert Transaction Use Case', () => {
  let revertTransactionUseCase: RevertTransactionUseCase;
  let createTransactionUseCase: CreateTransactionUseCase;
  let createInternalTransferUseCase: CreateInternalTransferUseCase;
  let accountRepository: Repository<Account>;
  let personRepository: Repository<Person>;
  let transactionRepository: Repository<Transaction>;

  let person: Person;
  let account: Account;
  let receiverAccount: Account;

  beforeEach(async () => {
    revertTransactionUseCase = container.resolve(
      TOKENS.RevertTransactionUseCase,
    );
    createTransactionUseCase = container.resolve(
      TOKENS.CreateTransactionUseCase,
    );
    createInternalTransferUseCase = container.resolve(
      TOKENS.CreateInternalTransferUseCase,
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
      balance: 100000,
      isDeleted: false,
    });

    receiverAccount = await accountRepository.save({
      branch: faker.number.int({ min: 100, max: 999 }).toString(),
      account: `${faker.number.int({ min: 1000000, max: 9999999 })}-${faker.number.int({ min: 1, max: 9 })}`,
      personId: person.id,
      balance: 50000,
      isDeleted: false,
    });
  });

  describe('Revert Credit Transaction', () => {
    it('should revert a credit transaction successfully', async () => {
      const createTransactionRequest = new CreateTransactionRequest();
      createTransactionRequest.value = 100;
      createTransactionRequest.description = 'Credit test';

      const creditTransaction = await createTransactionUseCase.execute({
        request: createTransactionRequest,
        accountId: account.id,
        jwtPayload: { personId: person.id, document: person.document },
      });

      const initialBalance = (await accountRepository.findOneBy({
        id: account.id,
      }))!.balance;

      const result = await revertTransactionUseCase.execute({
        accountId: account.id,
        transactionId: creditTransaction.id,
        jwtPayload: { personId: person.id, document: person.document },
      });

      const updatedAccount = await accountRepository.findOneBy({
        id: account.id,
      });
      const originalTransaction = await transactionRepository.findOneBy({
        id: creditTransaction.id,
      });
      const revertTransaction = await transactionRepository.findOneBy({
        id: result.id,
      });

      expect(result.id).toBeDefined();
      expect(result.value).toBe(-100);
      expect(result.description).toBe('Revert: Credit test');
      expect(updatedAccount!.balance).toBe(initialBalance - 10000);
      expect(originalTransaction!.revertedTransactionId).toBe(result.id);
      expect(revertTransaction!.type).toBe(TransactionType.DEBIT);
      expect(revertTransaction!.value).toBe(-10000);
    });

    it('should fail when insufficient balance for credit revert', async () => {
      const createTransactionRequest = new CreateTransactionRequest();
      createTransactionRequest.value = 500;
      createTransactionRequest.description = 'Large credit';

      const creditTransaction = await createTransactionUseCase.execute({
        request: createTransactionRequest,
        accountId: account.id,
        jwtPayload: { personId: person.id, document: person.document },
      });

      await accountRepository.update(account.id, { balance: 10000 });

      await expect(
        revertTransactionUseCase.execute({
          accountId: account.id,
          transactionId: creditTransaction.id,
          jwtPayload: { personId: person.id, document: person.document },
        }),
      ).rejects.toThrow(new AppError('Insufficient balance for revert', 400));
    });
  });

  describe('Revert Debit Transaction', () => {
    it('should revert a debit transaction successfully', async () => {
      const createTransactionRequest = new CreateTransactionRequest();
      createTransactionRequest.value = -200;
      createTransactionRequest.description = 'Debit test';

      const debitTransaction = await createTransactionUseCase.execute({
        request: createTransactionRequest,
        accountId: account.id,
        jwtPayload: { personId: person.id, document: person.document },
      });

      const initialBalance = (await accountRepository.findOneBy({
        id: account.id,
      }))!.balance;

      const result = await revertTransactionUseCase.execute({
        accountId: account.id,
        transactionId: debitTransaction.id,
        jwtPayload: { personId: person.id, document: person.document },
      });

      const updatedAccount = await accountRepository.findOneBy({
        id: account.id,
      });
      const originalTransaction = await transactionRepository.findOneBy({
        id: debitTransaction.id,
      });
      const revertTransaction = await transactionRepository.findOneBy({
        id: result.id,
      });

      expect(result.id).toBeDefined();
      expect(result.value).toBe(200);
      expect(result.description).toBe('Revert: Debit test');
      expect(updatedAccount!.balance).toBe(initialBalance + 20000);
      expect(originalTransaction!.revertedTransactionId).toBe(result.id);
      expect(revertTransaction!.type).toBe(TransactionType.CREDIT);
      expect(revertTransaction!.value).toBe(20000);
    });
  });

  describe('Revert Internal Transfer', () => {
    it('should revert an internal transfer successfully', async () => {
      const createInternalTransferRequest = new CreateInternalTransferRequest();
      createInternalTransferRequest.value = 300;
      createInternalTransferRequest.receiverAccountId = receiverAccount.id;
      createInternalTransferRequest.description = 'Transfer test';

      const transferTransaction = await createInternalTransferUseCase.execute({
        request: createInternalTransferRequest,
        accountId: account.id,
        jwtPayload: { personId: person.id, document: person.document },
      });

      const initialSenderBalance = (await accountRepository.findOneBy({
        id: account.id,
      }))!.balance;
      const initialReceiverBalance = (await accountRepository.findOneBy({
        id: receiverAccount.id,
      }))!.balance;

      const result = await revertTransactionUseCase.execute({
        accountId: account.id,
        transactionId: transferTransaction.id,
        jwtPayload: { personId: person.id, document: person.document },
      });

      const updatedSenderAccount = await accountRepository.findOneBy({
        id: account.id,
      });
      const updatedReceiverAccount = await accountRepository.findOneBy({
        id: receiverAccount.id,
      });

      expect(result.id).toBeDefined();
      expect(result.value).toBe(300);
      expect(result.description).toBe('Revert: Transfer test');
      expect(updatedSenderAccount!.balance).toBe(initialSenderBalance + 30000);
      expect(updatedReceiverAccount!.balance).toBe(
        initialReceiverBalance - 30000,
      );
    });

    it('should fail when insufficient balance in linked account for revert', async () => {
      const createInternalTransferRequest = new CreateInternalTransferRequest();
      createInternalTransferRequest.value = 400;
      createInternalTransferRequest.receiverAccountId = receiverAccount.id;
      createInternalTransferRequest.description = 'Large transfer';

      const transferTransaction = await createInternalTransferUseCase.execute({
        request: createInternalTransferRequest,
        accountId: account.id,
        jwtPayload: { personId: person.id, document: person.document },
      });

      await accountRepository.update(receiverAccount.id, { balance: 10000 });

      await expect(
        revertTransactionUseCase.execute({
          accountId: account.id,
          transactionId: transferTransaction.id,
          jwtPayload: { personId: person.id, document: person.document },
        }),
      ).rejects.toThrow(
        new AppError('Insufficient balance in linked account for revert', 400),
      );
    });
  });

  describe('Error Cases', () => {
    it('should fail when account not found', async () => {
      const fakeAccountId = faker.string.uuid();

      await expect(
        revertTransactionUseCase.execute({
          accountId: fakeAccountId,
          transactionId: faker.string.uuid(),
          jwtPayload: { personId: person.id, document: person.document },
        }),
      ).rejects.toThrow(new AppError('Account not found', 404));
    });

    it('should fail when transaction not found', async () => {
      const fakeTransactionId = faker.string.uuid();

      await expect(
        revertTransactionUseCase.execute({
          accountId: account.id,
          transactionId: fakeTransactionId,
          jwtPayload: { personId: person.id, document: person.document },
        }),
      ).rejects.toThrow(new AppError('Transaction not found', 404));
    });

    it('should fail when transaction already reverted', async () => {
      const createTransactionRequest = new CreateTransactionRequest();
      createTransactionRequest.value = 50;
      createTransactionRequest.description = 'Test transaction';

      const transaction = await createTransactionUseCase.execute({
        request: createTransactionRequest,
        accountId: account.id,
        jwtPayload: { personId: person.id, document: person.document },
      });

      await revertTransactionUseCase.execute({
        accountId: account.id,
        transactionId: transaction.id,
        jwtPayload: { personId: person.id, document: person.document },
      });

      await expect(
        revertTransactionUseCase.execute({
          accountId: account.id,
          transactionId: transaction.id,
          jwtPayload: { personId: person.id, document: person.document },
        }),
      ).rejects.toThrow(new AppError('Transaction already reverted', 400));
    });

    it('should fail when account does not belong to user', async () => {
      const anotherPerson = await personRepository.save({
        document: faker.number
          .int({ min: 10000000000, max: 99999999999 })
          .toString(),
        name: faker.person.fullName(),
        password: faker.internet.password(),
        isDeleted: false,
      });

      const anotherAccount = await accountRepository.save({
        branch: faker.number.int({ min: 100, max: 999 }).toString(),
        account: `${faker.number.int({ min: 1000000, max: 9999999 })}-${faker.number.int({ min: 1, max: 9 })}`,
        personId: anotherPerson.id,
        balance: 50000,
        isDeleted: false,
      });

      await expect(
        revertTransactionUseCase.execute({
          accountId: anotherAccount.id,
          transactionId: faker.string.uuid(),
          jwtPayload: { personId: person.id, document: person.document },
        }),
      ).rejects.toThrow(new AppError('Account not found', 404));
    });

    it('should fail when transaction does not belong to account', async () => {
      const createTransactionRequest = new CreateTransactionRequest();
      createTransactionRequest.value = 50;
      createTransactionRequest.description = 'Test transaction';

      const transaction = await createTransactionUseCase.execute({
        request: createTransactionRequest,
        accountId: account.id,
        jwtPayload: { personId: person.id, document: person.document },
      });

      await expect(
        revertTransactionUseCase.execute({
          accountId: receiverAccount.id,
          transactionId: transaction.id,
          jwtPayload: { personId: person.id, document: person.document },
        }),
      ).rejects.toThrow(new AppError('Transaction not found', 404));
    });
  });
});
