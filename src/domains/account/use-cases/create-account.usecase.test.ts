import 'reflect-metadata';
import { container } from 'tsyringe';
import axios from 'axios';
import { Account } from '../../../database/entities/Account';
import { testDataSource } from '../../../test/setup';
import { Repository } from 'typeorm';
import { AppError } from '../../../utils/errors/app.error';
import { CreateAccountRequest } from '../dtos/create-account.request';
import { ApiToken } from '../../../database/entities/ApiToken';

jest.mock('axios');
const mockedAxios = axios as jest.Mocked<typeof axios>;

const mockGetRepository = jest.fn();

jest.mock('../../../config/environment', () => ({
  config: {
    compliance: {
      baseUrl: 'https://api.compliance.test',
      email: 'test@example.com',
      password: 'test-password',
    },
  },
}));

jest.mock('../../../database/data-source', () => ({
  AppDataSource: {
    getRepository: mockGetRepository,
  },
}));

import { CreateAccountUseCase } from './create-account.usecase';
import { ComplianceProvider } from '../../../providers/compliance-api/compliance.provider';
import { ApiTokenService } from '../../../services/api-token.service';
import { CryptoService } from '../../../services/crypto.service';
import { TOKENS } from '../../../config/container';

describe('Create Account Use Case', () => {
  let createAccountUseCase: CreateAccountUseCase;
  let accountRepository: Repository<Account>;
  let apiTokenRepository: Repository<ApiToken>;
  let complianceProvider: ComplianceProvider;
  let apiTokenService: ApiTokenService;
  let mockPost: jest.MockedFunction<typeof axios.post>;

  beforeEach(async () => {
    // Limpar o container antes de cada teste
    container.clearInstances();

    accountRepository = testDataSource.getRepository(Account);
    apiTokenRepository = testDataSource.getRepository(ApiToken);

    // Limpeza completa do banco
    await accountRepository.clear();
    await apiTokenRepository.clear();

    mockGetRepository.mockImplementation((entity) => {
      if (entity === Account) {
        return accountRepository;
      }
      if (entity === ApiToken) {
        return apiTokenRepository;
      }
      // eslint-disable-next-line @typescript-eslint/no-unsafe-argument
      return testDataSource.getRepository(entity);
    });

    // Registrar dependências no container para testes
    container.register<Repository<Account>>(TOKENS.AccountRepository, {
      useValue: accountRepository,
    });

    container.register<ApiTokenService>(TOKENS.ApiTokenService, {
      useClass: ApiTokenService,
    });

    container.register<ComplianceProvider>(TOKENS.ComplianceProvider, {
      useClass: ComplianceProvider,
    });

    container.register<CreateAccountUseCase>(TOKENS.CreateAccountUseCase, {
      useClass: CreateAccountUseCase,
    });

    // Resolver as instâncias através do container
    apiTokenService = container.resolve(TOKENS.ApiTokenService);
    complianceProvider = container.resolve(TOKENS.ComplianceProvider);
    createAccountUseCase = container.resolve(TOKENS.CreateAccountUseCase);

    // eslint-disable-next-line @typescript-eslint/unbound-method
    mockPost = mockedAxios.post;

    jest.clearAllMocks();
  });

  afterEach(async () => {
    jest.clearAllMocks();
    container.clearInstances();

    // Limpeza adicional do banco no final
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
