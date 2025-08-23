import 'reflect-metadata';
import { container } from 'tsyringe';
import { Account, Person, Card } from '../../../database/entities';
import { Repository } from 'typeorm';
import { ListAccountCardsUseCase } from './list-account-cards.usecase';
import { TOKENS } from '../../../test/container-test-setup';
import { AppError } from '../../../utils/errors';
import { faker } from '@faker-js/faker';

describe('List Account Cards Use Case', () => {
  let listAccountCardsUseCase: ListAccountCardsUseCase;
  let cardRepository: Repository<Card>;
  let accountRepository: Repository<Account>;
  let personRepository: Repository<Person>;

  let person1: Person;
  let person2: Person;
  let account1: Account;
  let account2: Account;

  beforeEach(async () => {
    listAccountCardsUseCase = container.resolve(TOKENS.ListAccountCardsUseCase);
    cardRepository = container.resolve(TOKENS.CardRepository);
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
      isDeleted: false,
    });

    account2 = await accountRepository.save({
      branch: faker.number.int({ min: 100, max: 999 }).toString(),
      account: `${faker.number.int({ min: 1000000, max: 9999999 })}-${faker.number.int({ min: 1, max: 9 })}`,
      personId: person2.id,
      isDeleted: false,
    });
  });

  describe('Success scenarios', () => {
    it('should return all cards for the specified account with full card numbers', async () => {
      const card1 = await cardRepository.save({
        type: 'virtual',
        number: '5179744785946978',
        cvv: '123',
        accountId: account1.id,
        isDeleted: false,
      });

      const card2 = await cardRepository.save({
        type: 'physical',
        number: '4111111111111111',
        cvv: '456',
        accountId: account1.id,
        isDeleted: false,
      });

      await cardRepository.save({
        type: 'virtual',
        number: '1234567890123456',
        cvv: '789',
        accountId: account2.id,
        isDeleted: false,
      });

      const result = await listAccountCardsUseCase.execute({
        accountId: account1.id,
        jwtPayload: {
          personId: person1.id,
          document: person1.document,
        },
      });

      expect(result).toHaveLength(2);
      expect(result[0].id).toBe(card2.id);
      expect(result[0].type).toBe('physical');
      expect(result[0].number).toBe('4111111111111111');
      expect(result[0].cvv).toBe('456');
      expect(result[1].id).toBe(card1.id);
      expect(result[1].type).toBe('virtual');
      expect(result[1].number).toBe('5179744785946978');
      expect(result[1].cvv).toBe('123');
    });

    it('should return empty array when account has no cards', async () => {
      const result = await listAccountCardsUseCase.execute({
        accountId: account1.id,
        jwtPayload: {
          personId: person1.id,
          document: person1.document,
        },
      });

      expect(result).toHaveLength(0);
      expect(result).toEqual([]);
    });

    it('should not return cards from other accounts', async () => {
      await cardRepository.save({
        type: 'virtual',
        number: '5179744785946978',
        cvv: '123',
        accountId: account1.id,
        isDeleted: false,
      });

      await cardRepository.save({
        type: 'physical',
        number: '4111111111111111',
        cvv: '456',
        accountId: account2.id,
        isDeleted: false,
      });

      const result = await listAccountCardsUseCase.execute({
        accountId: account1.id,
        jwtPayload: {
          personId: person1.id,
          document: person1.document,
        },
      });

      expect(result).toHaveLength(1);
      expect(result[0].number).toBe('5179744785946978');
    });

    it('should not return deleted cards', async () => {
      await cardRepository.save({
        type: 'virtual',
        number: '5179744785946978',
        cvv: '123',
        accountId: account1.id,
        isDeleted: false,
      });

      await cardRepository.save({
        type: 'physical',
        number: '4111111111111111',
        cvv: '456',
        accountId: account1.id,
        isDeleted: true,
      });

      const result = await listAccountCardsUseCase.execute({
        accountId: account1.id,
        jwtPayload: {
          personId: person1.id,
          document: person1.document,
        },
      });

      expect(result).toHaveLength(1);
      expect(result[0].number).toBe('5179744785946978');
    });

    it('should return cards ordered by creation date (newest first)', async () => {
      const firstCard = await cardRepository.save({
        type: 'virtual',
        number: '1111111111111111',
        cvv: '111',
        accountId: account1.id,
        isDeleted: false,
      });

      await new Promise((resolve) => setTimeout(resolve, 10));

      const secondCard = await cardRepository.save({
        type: 'physical',
        number: '2222222222222222',
        cvv: '222',
        accountId: account1.id,
        isDeleted: false,
      });

      await new Promise((resolve) => setTimeout(resolve, 10));

      const thirdCard = await cardRepository.save({
        type: 'virtual',
        number: '3333333333333333',
        cvv: '333',
        accountId: account1.id,
        isDeleted: false,
      });

      const result = await listAccountCardsUseCase.execute({
        accountId: account1.id,
        jwtPayload: {
          personId: person1.id,
          document: person1.document,
        },
      });

      expect(result).toHaveLength(3);
      expect(result[0].id).toBe(thirdCard.id);
      expect(result[1].id).toBe(secondCard.id);
      expect(result[2].id).toBe(firstCard.id);
    });

    it('should return cards with correct response format and full numbers', async () => {
      const card = await cardRepository.save({
        type: 'virtual',
        number: '5179744785946978',
        cvv: '123',
        accountId: account1.id,
        isDeleted: false,
      });

      const result = await listAccountCardsUseCase.execute({
        accountId: account1.id,
        jwtPayload: {
          personId: person1.id,
          document: person1.document,
        },
      });

      expect(result).toHaveLength(1);
      expect(result[0]).toHaveProperty('id');
      expect(result[0]).toHaveProperty('type');
      expect(result[0]).toHaveProperty('number');
      expect(result[0]).toHaveProperty('cvv');
      expect(result[0]).toHaveProperty('createdAt');
      expect(result[0]).toHaveProperty('updatedAt');
      expect(result[0].id).toBe(card.id);
      expect(result[0].type).toBe('virtual');
      expect(result[0].number).toBe('5179744785946978');
      expect(result[0].cvv).toBe('123');
      expect(result[0].createdAt).toBeInstanceOf(Date);
      expect(result[0].updatedAt).toBeInstanceOf(Date);
    });
  });

  describe('Error scenarios', () => {
    it('should throw error when account not found', async () => {
      await expect(
        listAccountCardsUseCase.execute({
          accountId: faker.string.uuid(),
          jwtPayload: {
            personId: person1.id,
            document: person1.document,
          },
        }),
      ).rejects.toThrow(new AppError('Account not found', 404));
    });

    it('should throw error when trying to access account from another person', async () => {
      await expect(
        listAccountCardsUseCase.execute({
          accountId: account2.id,
          jwtPayload: {
            personId: person1.id,
            document: person1.document,
          },
        }),
      ).rejects.toThrow(new AppError('Account not found', 404));
    });

    it('should throw error when account is deleted', async () => {
      await accountRepository.update(account1.id, { isDeleted: true });

      await expect(
        listAccountCardsUseCase.execute({
          accountId: account1.id,
          jwtPayload: {
            personId: person1.id,
            document: person1.document,
          },
        }),
      ).rejects.toThrow(new AppError('Account not found', 404));
    });

    it('should return empty array for valid account with no cards', async () => {
      const result = await listAccountCardsUseCase.execute({
        accountId: account1.id,
        jwtPayload: {
          personId: person1.id,
          document: person1.document,
        },
      });

      expect(result).toEqual([]);
    });
  });
});
