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

    await personRepository.clear();

    mockGenerateToken.mockClear();
  });

  afterEach(async () => {
    await personRepository.clear();
  });

  describe('Success scenarios', () => {
    it('should login with valid CPF and password', async () => {
      const hashedPassword = await CryptoService.hashPassword('senha123');

      const savedPerson = await personRepository.save({
        name: 'João Silva',
        document: '12345678901',
        password: hashedPassword,
        isDeleted: false,
      });

      const request: LoginRequest = {
        document: '123.456.789-01',
        password: 'senha123',
      };

      mockGenerateToken.mockReturnValue('mock-jwt-token-cpf');

      const result = await loginPersonUseCase.execute(request);

      expect(result).toBeDefined();
      expect(result.token).toBe('mock-jwt-token-cpf');

      expect(mockGenerateToken).toHaveBeenCalledWith({
        personId: savedPerson.id,
        document: '12345678901',
      });
    });

    it('should login with valid CNPJ and password', async () => {
      const hashedPassword =
        await CryptoService.hashPassword('senhaEmpresa123');

      const savedPerson = await personRepository.save({
        name: 'Empresa LTDA',
        document: '12345678000195',
        password: hashedPassword,
        isDeleted: false,
      });

      const request: LoginRequest = {
        document: '12.345.678/0001-95',
        password: 'senhaEmpresa123',
      };

      mockGenerateToken.mockReturnValue('mock-jwt-token-cnpj');

      const result = await loginPersonUseCase.execute(request);

      expect(result).toBeDefined();
      expect(result.token).toBe('mock-jwt-token-cnpj');

      expect(mockGenerateToken).toHaveBeenCalledWith({
        personId: savedPerson.id,
        document: '12345678000195',
      });
    });

    it('should login with document without formatting', async () => {
      const hashedPassword = await CryptoService.hashPassword('senha123');

      const savedPerson = await personRepository.save({
        name: 'Test User',
        document: '98765432109',
        password: hashedPassword,
        isDeleted: false,
      });

      const request: LoginRequest = {
        document: '98765432109',
        password: 'senha123',
      };

      mockGenerateToken.mockReturnValue('mock-jwt-token-clean');

      const result = await loginPersonUseCase.execute(request);

      expect(result).toBeDefined();
      expect(result.token).toBe('mock-jwt-token-clean');

      expect(mockGenerateToken).toHaveBeenCalledWith({
        personId: savedPerson.id,
        document: '98765432109',
      });
    });
  });

  describe('Error scenarios', () => {
    it('should throw error when person does not exist', async () => {
      const request: LoginRequest = {
        document: '123.456.789-01',
        password: 'senha123',
      };

      await expect(loginPersonUseCase.execute(request)).rejects.toThrow(
        new AppError('Person not found with informed document', 404, {
          document: '12345678901',
        }),
      );

      expect(mockGenerateToken).not.toHaveBeenCalled();
    });

    it('should throw error when person is deleted', async () => {
      const hashedPassword = await CryptoService.hashPassword('senha123');

      await personRepository.save({
        name: 'Deleted User',
        document: '12345678901',
        password: hashedPassword,
        isDeleted: true,
      });

      const request: LoginRequest = {
        document: '123.456.789-01',
        password: 'senha123',
      };

      await expect(loginPersonUseCase.execute(request)).rejects.toThrow(
        new AppError('Person not found with informed document', 404, {
          document: '12345678901',
        }),
      );

      expect(mockGenerateToken).not.toHaveBeenCalled();
    });

    it('should throw error when password is invalid', async () => {
      const hashedPassword = await CryptoService.hashPassword('senha123');

      await personRepository.save({
        name: 'João Silva',
        document: '12345678901',
        password: hashedPassword,
        isDeleted: false,
      });

      const request: LoginRequest = {
        document: '123.456.789-01',
        password: 'senhaErrada',
      };

      await expect(loginPersonUseCase.execute(request)).rejects.toThrow(
        new AppError('Invalid password', 401, {
          document: '12345678901',
        }),
      );

      expect(mockGenerateToken).not.toHaveBeenCalled();
    });
  });
});
