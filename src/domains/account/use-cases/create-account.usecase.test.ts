import 'reflect-metadata';
import { container } from 'tsyringe';
import { Account, ApiToken } from '../../../database/entities';
import { Repository } from 'typeorm';
import { AppError } from '../../../utils/errors/app.error';
import { CreateAccountRequest } from '../dtos/create-account.request';
import { CreateAccountUseCase } from './create-account.usecase';
import { CryptoService } from '../../../services/crypto.service';
import { TOKENS } from '../../../test/container-test-setup';
import { mockedAxios } from '../../../test/jest-mocks';

describe('Create Account Use Case', () => {
  let createAccountUseCase: CreateAccountUseCase;
  let accountRepository: Repository<Account>;
  let apiTokenRepository: Repository<ApiToken>;
  let mockPost: jest.MockedFunction<typeof mockedAxios.post>;

  beforeEach(async () => {
    createAccountUseCase = container.resolve(TOKENS.CreateAccountUseCase);
    accountRepository = container.resolve(TOKENS.AccountRepository);
    apiTokenRepository = container.resolve(TOKENS.ApiTokenRepository);

    await accountRepository.clear();
    await apiTokenRepository.clear();

    // eslint-disable-next-line @typescript-eslint/unbound-method
    mockPost = mockedAxios.post;
  });

  afterEach(async () => {
    await accountRepository.clear();
    await apiTokenRepository.clear();
  });

  describe('Success scenarios', () => {
    it('should create account with valid CPF', async () => {
      const request: CreateAccountRequest = {
        name: '  João Silva  ',
        document: '123.456.789-01',
        password: 'senha123',
      };

      const mockCodeResponse = {
        data: {
          success: true,
          data: {
            userId: 'user-123',
            authCode: 'auth-code-123',
          },
        },
      };

      const mockTokenResponse = {
        data: {
          success: true,
          data: {
            idToken: 'id-token',
            accessToken: 'access-token-123',
            refreshToken: 'refresh-token-123',
          },
        },
      };

      const mockValidateResponse = {
        data: {
          success: true,
          data: {
            document: '12345678901',
            status: 1,
            reason: null,
          },
        },
      };

      mockPost
        .mockReset()
        .mockResolvedValueOnce(mockCodeResponse)
        .mockResolvedValueOnce(mockTokenResponse)
        .mockResolvedValueOnce(mockValidateResponse);

      const result = await createAccountUseCase.execute(request);

      expect(result).toBeDefined();
      expect(result.name).toBe('João Silva');
      expect(result.document).toBe('12345678901');
      expect(result.id).toBeDefined();
      expect(result.createdAt).toBeInstanceOf(Date);
      expect(result.updatedAt).toBeInstanceOf(Date);

      const savedAccount = await accountRepository.findOne({
        where: { id: result.id },
      });

      expect(savedAccount).toBeDefined();
      expect(savedAccount!.name).toBe('João Silva');
      expect(savedAccount!.document).toBe('12345678901');
      expect(savedAccount!.isDeleted).toBe(false);
      expect(savedAccount!.password).not.toBe('senha123');

      const isPasswordValid = await CryptoService.comparePassword(
        'senha123',
        savedAccount!.password,
      );
      expect(isPasswordValid).toBe(true);

      expect(mockPost).toHaveBeenCalledWith(
        'https://api.compliance.test/cpf/validate',
        { document: '12345678901' },
        { headers: { Authorization: 'Bearer access-token-123' } },
      );
    });

    it('should create account with valid CNPJ', async () => {
      const request: CreateAccountRequest = {
        name: 'Empresa LTDA',
        document: '12.345.678/0001-95',
        password: 'senhaEmpresa123',
      };

      const mockCodeResponse = {
        data: {
          success: true,
          data: {
            userId: 'user-123',
            authCode: 'auth-code-123',
          },
        },
      };

      const mockTokenResponse = {
        data: {
          success: true,
          data: {
            idToken: 'id-token',
            accessToken: 'access-token-123',
            refreshToken: 'refresh-token-123',
          },
        },
      };

      const mockValidateResponse = {
        data: {
          success: true,
          data: {
            document: '12345678000195',
            status: 1,
            reason: null,
          },
        },
      };

      mockPost
        .mockReset()
        .mockResolvedValueOnce(mockCodeResponse)
        .mockResolvedValueOnce(mockTokenResponse)
        .mockResolvedValueOnce(mockValidateResponse);

      const result = await createAccountUseCase.execute(request);

      expect(result).toBeDefined();
      expect(result.name).toBe('Empresa LTDA');
      expect(result.document).toBe('12345678000195');

      const savedAccount = await accountRepository.findOne({
        where: { id: result.id },
      });

      expect(savedAccount).toBeDefined();
      expect(savedAccount!.name).toBe('Empresa LTDA');
      expect(savedAccount!.document).toBe('12345678000195');
      expect(savedAccount!.isDeleted).toBe(false);
      expect(savedAccount!.password).not.toBe('senhaEmpresa123');

      const isPasswordValid = await CryptoService.comparePassword(
        'senhaEmpresa123',
        savedAccount!.password,
      );
      expect(isPasswordValid).toBe(true);

      expect(mockPost).toHaveBeenCalledWith(
        'https://api.compliance.test/cnpj/validate',
        { document: '12345678000195' },
        {
          headers: {
            Authorization: 'Bearer access-token-123',
          },
        },
      );
    });
  });

  describe('Error scenarios', () => {
    it('should throw error when account already exists', async () => {
      await accountRepository.save({
        name: 'Conta Existente',
        document: '12345678901',
        password: 'hashedpassword',
        isDeleted: false,
      });

      const request: CreateAccountRequest = {
        name: 'Nova Conta',
        document: '123.456.789-01',
        password: 'password123',
      };

      await expect(createAccountUseCase.execute(request)).rejects.toThrow(
        new AppError('Account already exists'),
      );

      expect(mockPost).not.toHaveBeenCalled();
    });

    it('should throw error when document is invalid', async () => {
      const request: CreateAccountRequest = {
        name: 'Test User',
        document: '11111111111',
        password: 'password123',
      };

      const mockCodeResponse = {
        data: {
          success: true,
          data: {
            userId: 'user-123',
            authCode: 'auth-code-123',
          },
        },
      };

      const mockTokenResponse = {
        data: {
          success: true,
          data: {
            idToken: 'id-token',
            accessToken: 'access-token-123',
            refreshToken: 'refresh-token-123',
          },
        },
      };

      const mockValidateResponse = {
        data: {
          success: true,
          data: {
            document: '11111111111',
            status: 2,
            reason: 'Invalid document',
          },
        },
      };

      mockPost
        .mockReset()
        .mockResolvedValueOnce(mockCodeResponse)
        .mockResolvedValueOnce(mockTokenResponse)
        .mockResolvedValueOnce(mockValidateResponse);

      await expect(createAccountUseCase.execute(request)).rejects.toThrow(
        new AppError('Invalid document', 400),
      );

      const accountCount = await accountRepository.count({
        where: { document: '11111111111' },
      });

      expect(accountCount).toBe(0);
    });

    it('should throw error when ComplianceProvider fails', async () => {
      const request: CreateAccountRequest = {
        name: 'Test User',
        document: '12345678901',
        password: 'password123',
      };

      const mockCodeResponse = {
        data: {
          success: true,
          data: {
            userId: 'user-123',
            authCode: 'auth-code-123',
          },
        },
      };

      const mockTokenResponse = {
        data: {
          success: true,
          data: {
            idToken: 'id-token',
            accessToken: 'access-token-123',
            refreshToken: 'refresh-token-123',
          },
        },
      };

      const mockValidateResponse = {
        data: {
          success: false,
          data: {
            document: '12345678901',
            status: 0,
            reason: 'Service unavailable',
          },
        },
      };

      mockPost
        .mockReset()
        .mockResolvedValueOnce(mockCodeResponse)
        .mockResolvedValueOnce(mockTokenResponse)
        .mockResolvedValueOnce(mockValidateResponse);

      await expect(createAccountUseCase.execute(request)).rejects.toThrow(
        new AppError('Invalid document', 400),
      );

      const accountCount = await accountRepository.count({
        where: { document: '12345678901' },
      });
      expect(accountCount).toBe(0);
    });
  });
});
