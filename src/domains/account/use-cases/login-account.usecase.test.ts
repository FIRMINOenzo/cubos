import 'reflect-metadata';
import { container } from 'tsyringe';
import { Account } from '../../../database/entities/Account';
import { testDataSource } from '../../../test/setup';
import { Repository } from 'typeorm';
import { AppError } from '../../../utils/errors/app.error';
import { LoginAccountRequest } from '../dtos/login-account.request';
import { LoginAccountUseCase } from './login-account.usecase';
import { CryptoService } from '../../../services/crypto.service';
import { JwtService } from '../../../services/jwt.service';
import { TOKENS } from '../../../config/container';
import { mockGetRepository } from '../../../test/jest-mocks';

describe('Login Account Use Case', () => {
  let loginAccountUseCase: LoginAccountUseCase;
  let accountRepository: Repository<Account>;
  // eslint-disable-next-line @typescript-eslint/unbound-method
  const mockGenerateToken = JwtService.generateToken as jest.MockedFunction<
    typeof JwtService.generateToken
  >;

  beforeEach(async () => {
    accountRepository = testDataSource.getRepository(Account);

    await accountRepository.clear();

    mockGetRepository.mockImplementation((entity) => {
      if (entity === Account) {
        return accountRepository;
      }
      // eslint-disable-next-line @typescript-eslint/no-unsafe-argument
      return testDataSource.getRepository(entity);
    });

    container.register<Repository<Account>>(TOKENS.AccountRepository, {
      useValue: accountRepository,
    });

    container.register<LoginAccountUseCase>(TOKENS.LoginAccountUseCase, {
      useClass: LoginAccountUseCase,
    });

    loginAccountUseCase = container.resolve(TOKENS.LoginAccountUseCase);

    mockGenerateToken.mockClear();
  });

  afterEach(async () => {
    await accountRepository.clear();
  });

  describe('Success scenarios', () => {
    it('should login with valid CPF and password', async () => {
      const hashedPassword = await CryptoService.hashPassword('senha123');

      const savedAccount = await accountRepository.save({
        name: 'João Silva',
        document: '12345678901',
        password: hashedPassword,
        isDeleted: false,
      });

      const request: LoginAccountRequest = {
        document: '123.456.789-01',
        password: 'senha123',
      };

      mockGenerateToken.mockReturnValue('mock-jwt-token-cpf');

      const result = await loginAccountUseCase.execute(request);

      expect(result).toBeDefined();
      expect(result.token).toBe('mock-jwt-token-cpf');

      expect(mockGenerateToken).toHaveBeenCalledWith({
        accountId: savedAccount.id,
        document: '12345678901',
      });
    });

    it('should login with valid CNPJ and password', async () => {
      const hashedPassword =
        await CryptoService.hashPassword('senhaEmpresa123');

      const savedAccount = await accountRepository.save({
        name: 'Empresa LTDA',
        document: '12345678000195',
        password: hashedPassword,
        isDeleted: false,
      });

      const request: LoginAccountRequest = {
        document: '12.345.678/0001-95',
        password: 'senhaEmpresa123',
      };

      mockGenerateToken.mockReturnValue('mock-jwt-token-cnpj');

      const result = await loginAccountUseCase.execute(request);

      expect(result).toBeDefined();
      expect(result.token).toBe('mock-jwt-token-cnpj');

      expect(mockGenerateToken).toHaveBeenCalledWith({
        accountId: savedAccount.id,
        document: '12345678000195',
      });
    });

    it('should login with document without formatting', async () => {
      const hashedPassword = await CryptoService.hashPassword('senha123');

      const savedAccount = await accountRepository.save({
        name: 'Test User',
        document: '98765432109',
        password: hashedPassword,
        isDeleted: false,
      });

      const request: LoginAccountRequest = {
        document: '98765432109',
        password: 'senha123',
      };

      mockGenerateToken.mockReturnValue('mock-jwt-token-clean');

      const result = await loginAccountUseCase.execute(request);

      expect(result).toBeDefined();
      expect(result.token).toBe('mock-jwt-token-clean');

      expect(mockGenerateToken).toHaveBeenCalledWith({
        accountId: savedAccount.id,
        document: '98765432109',
      });
    });
  });

  describe('Error scenarios', () => {
    it('should throw error when account does not exist', async () => {
      const request: LoginAccountRequest = {
        document: '123.456.789-01',
        password: 'senha123',
      };

      await expect(loginAccountUseCase.execute(request)).rejects.toThrow(
        new AppError('Account not found with informed document', 404, {
          document: '12345678901',
        }),
      );

      expect(mockGenerateToken).not.toHaveBeenCalled();
    });

    it('should throw error when account is deleted', async () => {
      const hashedPassword = await CryptoService.hashPassword('senha123');

      await accountRepository.save({
        name: 'Deleted User',
        document: '12345678901',
        password: hashedPassword,
        isDeleted: true,
      });

      const request: LoginAccountRequest = {
        document: '123.456.789-01',
        password: 'senha123',
      };

      await expect(loginAccountUseCase.execute(request)).rejects.toThrow(
        new AppError('Account not found with informed document', 404, {
          document: '12345678901',
        }),
      );

      expect(mockGenerateToken).not.toHaveBeenCalled();
    });

    it('should throw error when password is invalid', async () => {
      const hashedPassword = await CryptoService.hashPassword('senha123');

      await accountRepository.save({
        name: 'João Silva',
        document: '12345678901',
        password: hashedPassword,
        isDeleted: false,
      });

      const request: LoginAccountRequest = {
        document: '123.456.789-01',
        password: 'senhaErrada',
      };

      await expect(loginAccountUseCase.execute(request)).rejects.toThrow(
        new AppError('Invalid password', 401, {
          document: '12345678901',
        }),
      );

      expect(mockGenerateToken).not.toHaveBeenCalled();
    });
  });
});
