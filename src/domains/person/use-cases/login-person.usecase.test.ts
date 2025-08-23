import 'reflect-metadata';
import { container } from 'tsyringe';
import { Person } from '../../../database/entities';
import { Repository } from 'typeorm';
import { AppError } from '../../../utils/errors/app.error';
import { LoginRequest } from '../dtos/login.request';
import { LoginPersonUseCase } from './login-person.usecase';
import { CryptoService } from '../../../services/crypto.service';
import { JwtService } from '../../../services/jwt.service';
import { TOKENS } from '../../../test/container-test-setup';
import { faker } from '@faker-js/faker';

describe('Login Person Use Case', () => {
  let loginPersonUseCase: LoginPersonUseCase;
  let personRepository: Repository<Person>;
  // eslint-disable-next-line @typescript-eslint/unbound-method
  const mockGenerateToken = JwtService.generateToken as jest.MockedFunction<
    typeof JwtService.generateToken
  >;

  beforeEach(async () => {
    loginPersonUseCase = container.resolve(TOKENS.LoginPersonUseCase);
    personRepository = container.resolve(TOKENS.PersonRepository);

    mockGenerateToken.mockClear();
  });

  describe('Success scenarios', () => {
    it('should login with valid CPF and password', async () => {
      const password = faker.internet.password();
      const document = faker.string.numeric(11);

      const hashedPassword = await CryptoService.hashPassword(password);

      const savedPerson = await personRepository.save({
        name: faker.person.fullName(),
        document,
        password: hashedPassword,
        isDeleted: false,
      });

      const request: LoginRequest = {
        document,
        password,
      };

      mockGenerateToken.mockReturnValue('mock-jwt-token-cpf');

      const result = await loginPersonUseCase.execute(request);

      expect(result).toBeDefined();
      expect(result.token).toBe('mock-jwt-token-cpf');

      expect(mockGenerateToken).toHaveBeenCalledWith({
        personId: savedPerson.id,
        document,
      });
    });

    it('should login with valid CNPJ and password', async () => {
      const password = faker.internet.password();
      const document = faker.string.numeric(14);
      const hashedPassword = await CryptoService.hashPassword(password);

      const savedPerson = await personRepository.save({
        name: faker.company.name(),
        document,
        password: hashedPassword,
        isDeleted: false,
      });

      const request: LoginRequest = {
        document,
        password,
      };

      mockGenerateToken.mockReturnValue('mock-jwt-token-cnpj');

      const result = await loginPersonUseCase.execute(request);

      expect(result).toBeDefined();
      expect(result.token).toBe('mock-jwt-token-cnpj');

      expect(mockGenerateToken).toHaveBeenCalledWith({
        personId: savedPerson.id,
        document,
      });
    });
  });

  describe('Error scenarios', () => {
    it('should throw error when person does not exist', async () => {
      const request: LoginRequest = {
        document: faker.string.numeric(11),
        password: faker.internet.password(),
      };

      await expect(loginPersonUseCase.execute(request)).rejects.toThrow(
        new AppError('Person not found with informed document', 404, {
          document: request.document,
        }),
      );

      expect(mockGenerateToken).not.toHaveBeenCalled();
    });

    it('should throw error when person is deleted', async () => {
      const password = faker.internet.password();
      const hashedPassword = await CryptoService.hashPassword(password);

      await personRepository.save({
        name: faker.person.fullName(),
        document: faker.string.numeric(11),
        password: hashedPassword,
        isDeleted: true,
      });

      const request: LoginRequest = {
        document: faker.string.numeric(11),
        password,
      };

      await expect(loginPersonUseCase.execute(request)).rejects.toThrow(
        new AppError('Person not found with informed document', 404, {
          document: request.document,
        }),
      );

      expect(mockGenerateToken).not.toHaveBeenCalled();
    });

    it('should throw error when password is invalid', async () => {
      const password = faker.internet.password();
      const document = faker.string.numeric(11);
      const hashedPassword = await CryptoService.hashPassword(password);

      await personRepository.save({
        name: faker.person.fullName(),
        document,
        password: hashedPassword,
        isDeleted: false,
      });

      const request: LoginRequest = {
        document,
        password: faker.internet.password(),
      };

      await expect(loginPersonUseCase.execute(request)).rejects.toThrow(
        new AppError('Invalid password', 401, {
          document: request.document,
        }),
      );

      expect(mockGenerateToken).not.toHaveBeenCalled();
    });
  });
});
