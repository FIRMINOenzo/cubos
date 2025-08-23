import 'reflect-metadata';
import { container } from 'tsyringe';
import { Account, Person } from '../../../database/entities';
import { Repository } from 'typeorm';
import { ListAccountsUseCase } from './list-accounts.usecase';
import { TOKENS } from '../../../test/container-test-setup';
import { faker } from '@faker-js/faker';

describe('List Accounts Use Case', () => {
  let listAccountsUseCase: ListAccountsUseCase;
  let accountRepository: Repository<Account>;
  let personRepository: Repository<Person>;

  let person1: Person;
  let person2: Person;

  beforeEach(async () => {
    listAccountsUseCase = container.resolve(TOKENS.ListAccountsUseCase);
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
  });

  describe('Success scenarios', () => {
    it('should return all accounts for the authenticated person', async () => {
      const account1 = await accountRepository.save({
        branch: faker.number.int({ min: 100, max: 999 }).toString(),
        account: `${faker.number.int({ min: 1000000, max: 9999999 })}-${faker.number.int({ min: 1, max: 9 })}`,
        personId: person1.id,
        isDeleted: false,
      });

      const account2 = await accountRepository.save({
        branch: faker.number.int({ min: 100, max: 999 }).toString(),
        account: `${faker.number.int({ min: 1000000, max: 9999999 })}-${faker.number.int({ min: 1, max: 9 })}`,
        personId: person1.id,
        isDeleted: false,
      });

      await accountRepository.save({
        branch: faker.number.int({ min: 100, max: 999 }).toString(),
        account: `${faker.number.int({ min: 1000000, max: 9999999 })}-${faker.number.int({ min: 1, max: 9 })}`,
        personId: person2.id,
        isDeleted: false,
      });

      const result = await listAccountsUseCase.execute({
        jwtPayload: {
          personId: person1.id,
          document: person1.document,
        },
      });

      expect(result).toHaveLength(2);
      expect(result[0].id).toBe(account2.id);
      expect(result[0].branch).toBe(account2.branch);
      expect(result[0].account).toBe(account2.account);
      expect(result[1].id).toBe(account1.id);
      expect(result[1].branch).toBe(account1.branch);
      expect(result[1].account).toBe(account1.account);
    });

    it('should return empty array when person has no accounts', async () => {
      const result = await listAccountsUseCase.execute({
        jwtPayload: {
          personId: person1.id,
          document: person1.document,
        },
      });

      expect(result).toHaveLength(0);
      expect(result).toEqual([]);
    });

    it('should not return accounts from other persons', async () => {
      await accountRepository.save({
        branch: faker.number.int({ min: 100, max: 999 }).toString(),
        account: `${faker.number.int({ min: 1000000, max: 9999999 })}-${faker.number.int({ min: 1, max: 9 })}`,
        personId: person1.id,
        isDeleted: false,
      });

      await accountRepository.save({
        branch: faker.number.int({ min: 100, max: 999 }).toString(),
        account: `${faker.number.int({ min: 1000000, max: 9999999 })}-${faker.number.int({ min: 1, max: 9 })}`,
        personId: person2.id,
        isDeleted: false,
      });

      const result = await listAccountsUseCase.execute({
        jwtPayload: {
          personId: person1.id,
          document: person1.document,
        },
      });

      expect(result).toHaveLength(1);
      expect(result[0].id).toBeDefined();
    });

    it('should not return deleted accounts', async () => {
      await accountRepository.save({
        branch: faker.number.int({ min: 100, max: 999 }).toString(),
        account: `${faker.number.int({ min: 1000000, max: 9999999 })}-${faker.number.int({ min: 1, max: 9 })}`,
        personId: person1.id,
        isDeleted: false,
      });

      await accountRepository.save({
        branch: faker.number.int({ min: 100, max: 999 }).toString(),
        account: `${faker.number.int({ min: 1000000, max: 9999999 })}-${faker.number.int({ min: 1, max: 9 })}`,
        personId: person1.id,
        isDeleted: true,
      });

      const result = await listAccountsUseCase.execute({
        jwtPayload: {
          personId: person1.id,
          document: person1.document,
        },
      });

      expect(result).toHaveLength(1);
    });

    it('should return accounts ordered by creation date (newest first)', async () => {
      const firstAccount = await accountRepository.save({
        branch: faker.number.int({ min: 100, max: 999 }).toString(),
        account: `${faker.number.int({ min: 1000000, max: 9999999 })}-${faker.number.int({ min: 1, max: 9 })}`,
        personId: person1.id,
        isDeleted: false,
      });

      await new Promise((resolve) => setTimeout(resolve, 10));

      const secondAccount = await accountRepository.save({
        branch: faker.number.int({ min: 100, max: 999 }).toString(),
        account: `${faker.number.int({ min: 1000000, max: 9999999 })}-${faker.number.int({ min: 1, max: 9 })}`,
        personId: person1.id,
        isDeleted: false,
      });

      await new Promise((resolve) => setTimeout(resolve, 10));

      const thirdAccount = await accountRepository.save({
        branch: faker.number.int({ min: 100, max: 999 }).toString(),
        account: `${faker.number.int({ min: 1000000, max: 9999999 })}-${faker.number.int({ min: 1, max: 9 })}`,
        personId: person1.id,
        isDeleted: false,
      });

      const result = await listAccountsUseCase.execute({
        jwtPayload: {
          personId: person1.id,
          document: person1.document,
        },
      });

      expect(result).toHaveLength(3);
      expect(result[0].id).toBe(thirdAccount.id);
      expect(result[1].id).toBe(secondAccount.id);
      expect(result[2].id).toBe(firstAccount.id);
    });

    it('should return accounts with correct response format', async () => {
      const account = await accountRepository.save({
        branch: faker.number.int({ min: 100, max: 999 }).toString(),
        account: `${faker.number.int({ min: 1000000, max: 9999999 })}-${faker.number.int({ min: 1, max: 9 })}`,
        personId: person1.id,
        isDeleted: false,
      });

      const result = await listAccountsUseCase.execute({
        jwtPayload: {
          personId: person1.id,
          document: person1.document,
        },
      });

      expect(result).toHaveLength(1);
      expect(result[0]).toHaveProperty('id');
      expect(result[0]).toHaveProperty('branch');
      expect(result[0]).toHaveProperty('account');
      expect(result[0]).toHaveProperty('createdAt');
      expect(result[0]).toHaveProperty('updatedAt');
      expect(result[0].id).toBe(account.id);
      expect(result[0].branch).toBe(account.branch);
      expect(result[0].account).toBe(account.account);
      expect(result[0].createdAt).toBeInstanceOf(Date);
      expect(result[0].updatedAt).toBeInstanceOf(Date);
    });
  });
});
