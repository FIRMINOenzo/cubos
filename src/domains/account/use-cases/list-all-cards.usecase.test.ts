import 'reflect-metadata';
import { container } from 'tsyringe';
import { Account, Person, Card } from '../../../database/entities';
import { Repository } from 'typeorm';
import { ListAllCardsUseCase } from './list-all-cards.usecase';
import { ListCardsRequest } from '../dtos/list-cards.request';
import { TOKENS } from '../../../test/container-test-setup';
import { faker } from '@faker-js/faker';

describe('List All Cards Use Case', () => {
  let listAllCardsUseCase: ListAllCardsUseCase;
  let cardRepository: Repository<Card>;
  let accountRepository: Repository<Account>;
  let personRepository: Repository<Person>;

  let person1: Person;
  let person2: Person;
  let account1: Account;
  let account2: Account;
  let account3: Account;

  beforeEach(async () => {
    listAllCardsUseCase = container.resolve(TOKENS.ListAllCardsUseCase);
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
      personId: person1.id,
      isDeleted: false,
    });

    account3 = await accountRepository.save({
      branch: faker.number.int({ min: 100, max: 999 }).toString(),
      account: `${faker.number.int({ min: 1000000, max: 9999999 })}-${faker.number.int({ min: 1, max: 9 })}`,
      personId: person2.id,
      isDeleted: false,
    });
  });

  describe('Success scenarios', () => {
    it('should return all cards from all accounts of the authenticated person with last 4 digits', async () => {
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

      await cardRepository.save({
        type: 'virtual',
        number: '1234567890123456',
        cvv: '789',
        accountId: account3.id,
        isDeleted: false,
      });

      const request = new ListCardsRequest();
      request.itemsPerPage = 10;
      request.currentPage = 1;

      const result = await listAllCardsUseCase.execute({
        request,
        jwtPayload: {
          personId: person1.id,
          document: person1.document,
        },
      });

      expect(result.cards).toHaveLength(2);
      expect(result.cards[0].number).toBe('1111');
      expect(result.cards[1].number).toBe('6978');
      expect(result.pagination.itemsPerPage).toBe(10);
      expect(result.pagination.currentPage).toBe(1);
    });

    it('should return paginated results with default values', async () => {
      for (let i = 0; i < 15; i++) {
        await cardRepository.save({
          type: 'virtual',
          number: `1234567890123${i.toString().padStart(3, '0')}`,
          cvv: faker.number.int({ min: 100, max: 999 }).toString(),
          accountId: account1.id,
          isDeleted: false,
        });
      }

      const request = new ListCardsRequest();

      const result = await listAllCardsUseCase.execute({
        request,
        jwtPayload: {
          personId: person1.id,
          document: person1.document,
        },
      });

      expect(result.cards).toHaveLength(10);
      expect(result.pagination.itemsPerPage).toBe(10);
      expect(result.pagination.currentPage).toBe(1);
    });

    it('should return paginated results with custom pagination', async () => {
      for (let i = 0; i < 8; i++) {
        await cardRepository.save({
          type: 'virtual',
          number: `1111222233334${i.toString().padStart(3, '0')}`,
          cvv: faker.number.int({ min: 100, max: 999 }).toString(),
          accountId: account1.id,
          isDeleted: false,
        });
      }

      const request = new ListCardsRequest();
      request.itemsPerPage = 3;
      request.currentPage = 2;

      const result = await listAllCardsUseCase.execute({
        request,
        jwtPayload: {
          personId: person1.id,
          document: person1.document,
        },
      });

      expect(result.cards).toHaveLength(3);
      expect(result.pagination.itemsPerPage).toBe(3);
      expect(result.pagination.currentPage).toBe(2);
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
        accountId: account2.id,
        isDeleted: false,
      });

      const request = new ListCardsRequest();
      request.itemsPerPage = 10;
      request.currentPage = 1;

      const result = await listAllCardsUseCase.execute({
        request,
        jwtPayload: {
          personId: person1.id,
          document: person1.document,
        },
      });

      expect(result.cards).toHaveLength(3);
      expect(result.cards[0].id).toBe(thirdCard.id);
      expect(result.cards[1].id).toBe(secondCard.id);
      expect(result.cards[2].id).toBe(firstCard.id);
    });

    it('should return empty array when person has no accounts', async () => {
      const personWithoutAccounts = await personRepository.save({
        document: faker.number
          .int({ min: 10000000000, max: 99999999999 })
          .toString(),
        name: faker.person.fullName(),
        password: faker.internet.password(),
        isDeleted: false,
      });

      const request = new ListCardsRequest();
      request.itemsPerPage = 10;
      request.currentPage = 1;

      const result = await listAllCardsUseCase.execute({
        request,
        jwtPayload: {
          personId: personWithoutAccounts.id,
          document: personWithoutAccounts.document,
        },
      });

      expect(result.cards).toHaveLength(0);
      expect(result.cards).toEqual([]);
      expect(result.pagination.itemsPerPage).toBe(10);
      expect(result.pagination.currentPage).toBe(1);
    });

    it('should return empty array when person has accounts but no cards', async () => {
      const request = new ListCardsRequest();
      request.itemsPerPage = 10;
      request.currentPage = 1;

      const result = await listAllCardsUseCase.execute({
        request,
        jwtPayload: {
          personId: person1.id,
          document: person1.document,
        },
      });

      expect(result.cards).toHaveLength(0);
      expect(result.cards).toEqual([]);
      expect(result.pagination.itemsPerPage).toBe(10);
      expect(result.pagination.currentPage).toBe(1);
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

      const request = new ListCardsRequest();
      request.itemsPerPage = 10;
      request.currentPage = 1;

      const result = await listAllCardsUseCase.execute({
        request,
        jwtPayload: {
          personId: person1.id,
          document: person1.document,
        },
      });

      expect(result.cards).toHaveLength(1);
      expect(result.cards[0].number).toBe('6978');
    });

    it('should not return cards from deleted accounts', async () => {
      await cardRepository.save({
        type: 'virtual',
        number: '5179744785946978',
        cvv: '123',
        accountId: account1.id,
        isDeleted: false,
      });

      await accountRepository.update(account1.id, { isDeleted: true });

      const request = new ListCardsRequest();
      request.itemsPerPage = 10;
      request.currentPage = 1;

      const result = await listAllCardsUseCase.execute({
        request,
        jwtPayload: {
          personId: person1.id,
          document: person1.document,
        },
      });

      expect(result.cards).toHaveLength(0);
    });

    it('should return cards with correct response format and last 4 digits', async () => {
      const card = await cardRepository.save({
        type: 'virtual',
        number: '5179744785946978',
        cvv: '123',
        accountId: account1.id,
        isDeleted: false,
      });

      const request = new ListCardsRequest();
      request.itemsPerPage = 10;
      request.currentPage = 1;

      const result = await listAllCardsUseCase.execute({
        request,
        jwtPayload: {
          personId: person1.id,
          document: person1.document,
        },
      });

      expect(result.cards).toHaveLength(1);
      expect(result.cards[0]).toHaveProperty('id');
      expect(result.cards[0]).toHaveProperty('type');
      expect(result.cards[0]).toHaveProperty('number');
      expect(result.cards[0]).toHaveProperty('cvv');
      expect(result.cards[0]).toHaveProperty('createdAt');
      expect(result.cards[0]).toHaveProperty('updatedAt');
      expect(result.cards[0].id).toBe(card.id);
      expect(result.cards[0].type).toBe('virtual');
      expect(result.cards[0].number).toBe('6978');
      expect(result.cards[0].cvv).toBe('123');
      expect(result.cards[0].createdAt).toBeInstanceOf(Date);
      expect(result.cards[0].updatedAt).toBeInstanceOf(Date);
    });

    it('should handle pagination correctly when requesting page beyond available data', async () => {
      await cardRepository.save({
        type: 'virtual',
        number: '5179744785946978',
        cvv: '123',
        accountId: account1.id,
        isDeleted: false,
      });

      const request = new ListCardsRequest();
      request.itemsPerPage = 10;
      request.currentPage = 2;

      const result = await listAllCardsUseCase.execute({
        request,
        jwtPayload: {
          personId: person1.id,
          document: person1.document,
        },
      });

      expect(result.cards).toHaveLength(0);
      expect(result.pagination.itemsPerPage).toBe(10);
      expect(result.pagination.currentPage).toBe(2);
    });
  });
});
