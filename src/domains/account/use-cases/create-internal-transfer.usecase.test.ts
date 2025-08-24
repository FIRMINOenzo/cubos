import 'reflect-metadata';
import { container } from 'tsyringe';
import { Account, Person, Transaction } from '../../../database/entities';
import { Repository } from 'typeorm';
import { CreateInternalTransferRequest } from '../dtos/create-internal-transfer.request';
import { CreateInternalTransferUseCase } from './create-internal-transfer.usecase';
import { TOKENS } from '../../../test/container-test-setup';
import { AppError } from '../../../utils/errors';
import { faker } from '@faker-js/faker';

describe('Create Internal Transfer Use Case', () => {
  let createInternalTransferUseCase: CreateInternalTransferUseCase;
  let accountRepository: Repository<Account>;
  let personRepository: Repository<Person>;
  let transactionRepository: Repository<Transaction>;

  let person: Person;
  let senderAccount: Account;
  let receiverAccount: Account;

  beforeEach(async () => {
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

    senderAccount = await accountRepository.save({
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

  it.only('test', async () => {
    const account = await accountRepository.save({
      branch: faker.number.int({ min: 100, max: 999 }).toString(),
      account: `${faker.number.int({ min: 1000000, max: 9999999 })}-${faker.number.int({ min: 1, max: 9 })}`,
      personId: person.id,
      balance: 50000,
      isDeleted: false,
    });
    const createdAccount = await accountRepository.findOne({
      where: {
        id: account.id,
      },
    });

    console.log(createdAccount);
  });

  describe('Success scenarios', () => {
    it('should create internal transfer and update both account balances', async () => {
      const request: CreateInternalTransferRequest = {
        receiverAccountId: receiverAccount.id,
        value: 200.5,
        description: faker.lorem.sentence(),
      };

      const initialSenderBalance = Number(senderAccount.balance);
      const initialReceiverBalance = Number(receiverAccount.balance);

      const result = await createInternalTransferUseCase.execute({
        request,
        accountId: senderAccount.id,
        jwtPayload: {
          personId: person.id,
          document: person.document,
        },
      });

      expect(result).toBeDefined();
      expect(result.value).toBe(-request.value);
      expect(result.description).toBe(request.description);

      const [updatedSender, updatedReceiver] = await Promise.all([
        accountRepository.findOne({ where: { id: senderAccount.id } }),
        accountRepository.findOne({ where: { id: receiverAccount.id } }),
      ]);

      expect(updatedSender!.balance).toBe(initialSenderBalance - 20050);
      expect(updatedReceiver!.balance).toBe(initialReceiverBalance + 20050);

      const transactions = await transactionRepository.find({
        where: [
          { accountId: senderAccount.id },
          { accountId: receiverAccount.id },
        ],
        order: { createdAt: 'DESC' },
      });

      expect(transactions).toHaveLength(2);

      const debitTransaction = transactions.find((t) => t.value < 0);
      const creditTransaction = transactions.find((t) => t.value > 0);

      expect(debitTransaction).toBeDefined();
      expect(debitTransaction!.value).toBe(-20050);
      expect(debitTransaction!.type).toBe('debit');
      expect(debitTransaction!.accountId).toBe(senderAccount.id);

      expect(creditTransaction).toBeDefined();
      expect(creditTransaction!.value).toBe(20050);
      expect(creditTransaction!.type).toBe('credit');
      expect(creditTransaction!.accountId).toBe(receiverAccount.id);

      expect(debitTransaction!.linkedTransactionId).toBe(creditTransaction!.id);
      expect(creditTransaction!.linkedTransactionId).toBe(debitTransaction!.id);
    });

    it('should allow transfer with exact sender balance', async () => {
      const request: CreateInternalTransferRequest = {
        receiverAccountId: receiverAccount.id,
        value: 1000.0,
        description: faker.lorem.sentence(),
      };

      const result = await createInternalTransferUseCase.execute({
        request,
        accountId: senderAccount.id,
        jwtPayload: {
          personId: person.id,
          document: person.document,
        },
      });

      expect(result).toBeDefined();

      const updatedSender = await accountRepository.findOne({
        where: { id: senderAccount.id },
      });

      expect(updatedSender!.balance).toBe(0);
    });

    it('should work when receiver account belongs to different person', async () => {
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
        balance: 0,
        isDeleted: false,
      });

      const request: CreateInternalTransferRequest = {
        receiverAccountId: anotherAccount.id,
        value: 100.0,
        description: faker.lorem.sentence(),
      };

      const result = await createInternalTransferUseCase.execute({
        request,
        accountId: senderAccount.id,
        jwtPayload: {
          personId: person.id,
          document: person.document,
        },
      });

      expect(result).toBeDefined();

      const updatedReceiver = await accountRepository.findOne({
        where: { id: anotherAccount.id },
      });

      expect(updatedReceiver!.balance).toBe(10000);
    });
  });

  describe('Error scenarios', () => {
    it('should throw error when trying to transfer to the same account', async () => {
      const request: CreateInternalTransferRequest = {
        receiverAccountId: senderAccount.id,
        value: 100.0,
        description: faker.lorem.sentence(),
      };

      await expect(
        createInternalTransferUseCase.execute({
          request,
          accountId: senderAccount.id,
          jwtPayload: {
            personId: person.id,
            document: person.document,
          },
        }),
      ).rejects.toThrow(
        new AppError('Cannot transfer to the same account', 400),
      );
    });

    it('should allow negative values for reverse transfer', async () => {
      const request: CreateInternalTransferRequest = {
        receiverAccountId: receiverAccount.id,
        value: -100.0,
        description: faker.lorem.sentence(),
      };

      const initialSenderBalance = Number(senderAccount.balance);
      const initialReceiverBalance = Number(receiverAccount.balance);

      const result = await createInternalTransferUseCase.execute({
        request,
        accountId: senderAccount.id,
        jwtPayload: {
          personId: person.id,
          document: person.document,
        },
      });

      expect(result).toBeDefined();
      expect(result.value).toBe(-100.0);

      const [updatedSender, updatedReceiver] = await Promise.all([
        accountRepository.findOne({ where: { id: senderAccount.id } }),
        accountRepository.findOne({ where: { id: receiverAccount.id } }),
      ]);

      expect(updatedSender!.balance).toBe(initialSenderBalance + 10000);
      expect(updatedReceiver!.balance).toBe(initialReceiverBalance - 10000);
    });

    it('should throw error when transfer value is zero', async () => {
      const request: CreateInternalTransferRequest = {
        receiverAccountId: receiverAccount.id,
        value: 0,
        description: faker.lorem.sentence(),
      };

      await expect(
        createInternalTransferUseCase.execute({
          request,
          accountId: senderAccount.id,
          jwtPayload: {
            personId: person.id,
            document: person.document,
          },
        }),
      ).rejects.toThrow(new AppError('Transfer value cannot be zero', 400));
    });

    it('should throw error when sender account does not exist', async () => {
      const request: CreateInternalTransferRequest = {
        receiverAccountId: receiverAccount.id,
        value: 100.0,
        description: faker.lorem.sentence(),
      };

      await expect(
        createInternalTransferUseCase.execute({
          request,
          accountId: faker.string.uuid(),
          jwtPayload: {
            personId: person.id,
            document: person.document,
          },
        }),
      ).rejects.toThrow(
        new AppError('Origin account not found or access denied', 404),
      );
    });

    it('should throw error when sender account belongs to different person', async () => {
      const anotherPerson = await personRepository.save({
        document: faker.number
          .int({ min: 10000000000, max: 99999999999 })
          .toString(),
        name: faker.person.fullName(),
        password: faker.internet.password(),
        isDeleted: false,
      });

      const request: CreateInternalTransferRequest = {
        receiverAccountId: receiverAccount.id,
        value: 100.0,
        description: faker.lorem.sentence(),
      };

      await expect(
        createInternalTransferUseCase.execute({
          request,
          accountId: senderAccount.id,
          jwtPayload: {
            personId: anotherPerson.id,
            document: anotherPerson.document,
          },
        }),
      ).rejects.toThrow(
        new AppError('Origin account not found or access denied', 404),
      );
    });

    it('should throw error when receiver account does not exist', async () => {
      const request: CreateInternalTransferRequest = {
        receiverAccountId: faker.string.uuid(),
        value: 100.0,
        description: faker.lorem.sentence(),
      };

      await expect(
        createInternalTransferUseCase.execute({
          request,
          accountId: senderAccount.id,
          jwtPayload: {
            personId: person.id,
            document: person.document,
          },
        }),
      ).rejects.toThrow(new AppError('Destination account not found', 404));
    });

    it('should throw error when sender has insufficient balance', async () => {
      const request: CreateInternalTransferRequest = {
        receiverAccountId: receiverAccount.id,
        value: 1500.0,
        description: faker.lorem.sentence(),
      };

      await expect(
        createInternalTransferUseCase.execute({
          request,
          accountId: senderAccount.id,
          jwtPayload: {
            personId: person.id,
            document: person.document,
          },
        }),
      ).rejects.toThrow(new AppError('Insufficient balance', 400));
    });

    it('should throw error when sender account is deleted', async () => {
      await accountRepository.update(senderAccount.id, { isDeleted: true });

      const request: CreateInternalTransferRequest = {
        receiverAccountId: receiverAccount.id,
        value: 100.0,
        description: faker.lorem.sentence(),
      };

      await expect(
        createInternalTransferUseCase.execute({
          request,
          accountId: senderAccount.id,
          jwtPayload: {
            personId: person.id,
            document: person.document,
          },
        }),
      ).rejects.toThrow(
        new AppError('Origin account not found or access denied', 404),
      );
    });

    it('should throw error when receiver account is deleted', async () => {
      await accountRepository.update(receiverAccount.id, { isDeleted: true });

      const request: CreateInternalTransferRequest = {
        receiverAccountId: receiverAccount.id,
        value: 100.0,
        description: faker.lorem.sentence(),
      };

      await expect(
        createInternalTransferUseCase.execute({
          request,
          accountId: senderAccount.id,
          jwtPayload: {
            personId: person.id,
            document: person.document,
          },
        }),
      ).rejects.toThrow(new AppError('Destination account not found', 404));
    });
  });
});
