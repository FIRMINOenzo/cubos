import 'reflect-metadata';
import { container } from 'tsyringe';
import { Account, Person, Card } from '../../../database/entities';
import { Repository } from 'typeorm';
import { CreateCardRequest } from '../dtos/create-card.request';
import { CreateCardUseCase } from './create-card.usecase';
import { TOKENS } from '../../../test/container-test-setup';
import { AppError } from '../../../utils/errors';
import { faker } from '@faker-js/faker';

describe('Create Card Use Case', () => {
  let createCardUseCase: CreateCardUseCase;
  let cardRepository: Repository<Card>;
  let accountRepository: Repository<Account>;
  let personRepository: Repository<Person>;

  let person: Person;
  let account: Account;
  let otherAccount: Account;

  beforeEach(async () => {
    createCardUseCase = container.resolve(TOKENS.CreateCardUseCase);
    cardRepository = container.resolve(TOKENS.CardRepository);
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

    account = await accountRepository.save({
      branch: faker.number.int({ min: 100, max: 999 }).toString(),
      account: `${faker.number.int({ min: 1000000, max: 9999999 })}-${faker.number.int({ min: 1, max: 9 })}`,
      personId: person.id,
      isDeleted: false,
    });

    const otherPerson = await personRepository.save({
      document: faker.number
        .int({ min: 10000000000, max: 99999999999 })
        .toString(),
      name: faker.person.fullName(),
      password: faker.internet.password(),
      isDeleted: false,
    });

    otherAccount = await accountRepository.save({
      branch: faker.number.int({ min: 100, max: 999 }).toString(),
      account: `${faker.number.int({ min: 1000000, max: 9999999 })}-${faker.number.int({ min: 1, max: 9 })}`,
      personId: otherPerson.id,
      isDeleted: false,
    });
  });

  describe('Success scenarios', () => {
    it('should create virtual card successfully', async () => {
      const request: CreateCardRequest = {
        type: 'virtual',
        number: '5179 7447 8594 6978',
        cvv: '123',
      };

      const result = await createCardUseCase.execute({
        request,
        accountId: account.id,
        jwtPayload: {
          personId: person.id,
          document: person.document,
        },
      });

      expect(result).toBeDefined();
      expect(result.type).toBe('virtual');
      expect(result.number).toBe('6978');
      expect(result.cvv).toBe('123');
      expect(result.id).toBeDefined();
      expect(result.createdAt).toBeInstanceOf(Date);
      expect(result.updatedAt).toBeInstanceOf(Date);

      const savedCard = await cardRepository.findOne({
        where: { id: result.id },
      });

      expect(savedCard).toBeDefined();
      expect(savedCard!.type).toBe('virtual');
      expect(savedCard!.number).toBe('5179744785946978');
      expect(savedCard!.cvv).toBe('123');
      expect(savedCard!.accountId).toBe(account.id);
      expect(savedCard!.isDeleted).toBe(false);
    });

    it('should create physical card successfully', async () => {
      const request: CreateCardRequest = {
        type: 'physical',
        number: '4111 1111 1111 1111',
        cvv: '456',
      };

      const result = await createCardUseCase.execute({
        request,
        accountId: account.id,
        jwtPayload: {
          personId: person.id,
          document: person.document,
        },
      });

      expect(result).toBeDefined();
      expect(result.type).toBe('physical');
      expect(result.number).toBe('1111');
      expect(result.cvv).toBe('456');
    });

    it('should create multiple virtual cards for same account', async () => {
      const request1: CreateCardRequest = {
        type: 'virtual',
        number: '5179 7447 8594 6978',
        cvv: '123',
      };

      const request2: CreateCardRequest = {
        type: 'virtual',
        number: '4111 1111 1111 1111',
        cvv: '456',
      };

      const [card1, card2] = await Promise.all([
        createCardUseCase.execute({
          request: request1,
          accountId: account.id,
          jwtPayload: {
            personId: person.id,
            document: person.document,
          },
        }),
        createCardUseCase.execute({
          request: request2,
          accountId: account.id,
          jwtPayload: {
            personId: person.id,
            document: person.document,
          },
        }),
      ]);

      expect(card1).toBeDefined();
      expect(card2).toBeDefined();
      expect(card1.type).toBe('virtual');
      expect(card2.type).toBe('virtual');
    });

    it('should remove spaces from card number', async () => {
      const request: CreateCardRequest = {
        type: 'virtual',
        number: '   5179   7447   8594   6978   ',
        cvv: '123',
      };

      const result = await createCardUseCase.execute({
        request,
        accountId: account.id,
        jwtPayload: {
          personId: person.id,
          document: person.document,
        },
      });

      const savedCard = await cardRepository.findOne({
        where: { id: result.id },
      });

      expect(savedCard!.number).toBe('5179744785946978');
      expect(result.number).toBe('6978');
    });
  });

  describe('Error scenarios', () => {
    it('should throw error when account not found', async () => {
      const request: CreateCardRequest = {
        type: 'virtual',
        number: '5179 7447 8594 6978',
        cvv: '123',
      };

      await expect(
        createCardUseCase.execute({
          request,
          accountId: faker.string.uuid(),
          jwtPayload: {
            personId: person.id,
            document: person.document,
          },
        }),
      ).rejects.toThrow(new AppError('Account not found', 404));
    });

    it('should throw error when trying to access account from another person', async () => {
      const request: CreateCardRequest = {
        type: 'virtual',
        number: '5179 7447 8594 6978',
        cvv: '123',
      };

      await expect(
        createCardUseCase.execute({
          request,
          accountId: otherAccount.id,
          jwtPayload: {
            personId: person.id,
            document: person.document,
          },
        }),
      ).rejects.toThrow(new AppError('Account not found', 404));
    });

    it('should throw error when trying to create second physical card', async () => {
      const request: CreateCardRequest = {
        type: 'physical',
        number: '5179 7447 8594 6978',
        cvv: '123',
      };

      await createCardUseCase.execute({
        request,
        accountId: account.id,
        jwtPayload: {
          personId: person.id,
          document: person.document,
        },
      });

      const secondRequest: CreateCardRequest = {
        type: 'physical',
        number: '4111 1111 1111 1111',
        cvv: '456',
      };

      await expect(
        createCardUseCase.execute({
          request: secondRequest,
          accountId: account.id,
          jwtPayload: {
            personId: person.id,
            document: person.document,
          },
        }),
      ).rejects.toThrow(
        new AppError('Account can only have one physical card', 400),
      );
    });

    it('should throw error when account is deleted', async () => {
      await accountRepository.update(account.id, { isDeleted: true });

      const request: CreateCardRequest = {
        type: 'virtual',
        number: '5179 7447 8594 6978',
        cvv: '123',
      };

      await expect(
        createCardUseCase.execute({
          request,
          accountId: account.id,
          jwtPayload: {
            personId: person.id,
            document: person.document,
          },
        }),
      ).rejects.toThrow(new AppError('Account not found', 404));
    });

    it('should allow creating physical card after deleting existing one', async () => {
      const request1: CreateCardRequest = {
        type: 'physical',
        number: '5179 7447 8594 6978',
        cvv: '123',
      };

      const firstCard = await createCardUseCase.execute({
        request: request1,
        accountId: account.id,
        jwtPayload: {
          personId: person.id,
          document: person.document,
        },
      });

      await cardRepository.update(firstCard.id, { isDeleted: true });

      const request2: CreateCardRequest = {
        type: 'physical',
        number: '4111 1111 1111 1111',
        cvv: '456',
      };

      const result = await createCardUseCase.execute({
        request: request2,
        accountId: account.id,
        jwtPayload: {
          personId: person.id,
          document: person.document,
        },
      });

      expect(result).toBeDefined();
      expect(result.type).toBe('physical');
      expect(result.number).toBe('1111');
    });
  });
});
