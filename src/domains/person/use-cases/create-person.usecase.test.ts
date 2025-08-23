import 'reflect-metadata';
import { container } from 'tsyringe';
import { ApiToken, Person } from '../../../database/entities';
import { Repository } from 'typeorm';
import { AppError } from '../../../utils/errors/app.error';
import { CreatePersonRequest } from '../dtos/create-person.request';
import { CreatePersonUseCase } from './create-person.usecase';
import { CryptoService } from '../../../services/crypto.service';
import { TOKENS } from '../../../test/container-test-setup';
import { mockedAxios } from '../../../test/jest-mocks';

describe('Create Person Use Case', () => {
  let createPersonUseCase: CreatePersonUseCase;
  let personRepository: Repository<Person>;
  let apiTokenRepository: Repository<ApiToken>;
  let mockPost: jest.MockedFunction<typeof mockedAxios.post>;

  beforeEach(async () => {
    createPersonUseCase = container.resolve(TOKENS.CreatePersonUseCase);
    personRepository = container.resolve(TOKENS.PersonRepository);
    apiTokenRepository = container.resolve(TOKENS.ApiTokenRepository);

    await personRepository.clear();
    await apiTokenRepository.clear();

    // eslint-disable-next-line @typescript-eslint/unbound-method
    mockPost = mockedAxios.post;
  });

  afterEach(async () => {
    await personRepository.clear();
    await apiTokenRepository.clear();
  });

  describe('Success scenarios', () => {
    it('should create person with valid CPF', async () => {
      const request: CreatePersonRequest = {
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

      const result = await createPersonUseCase.execute(request);

      expect(result).toBeDefined();
      expect(result.name).toBe('João Silva');
      expect(result.document).toBe('12345678901');
      expect(result.id).toBeDefined();
      expect(result.createdAt).toBeInstanceOf(Date);
      expect(result.updatedAt).toBeInstanceOf(Date);

      const savedPerson = await personRepository.findOne({
        where: { id: result.id },
      });

      expect(savedPerson).toBeDefined();
      expect(savedPerson!.name).toBe('João Silva');
      expect(savedPerson!.document).toBe('12345678901');
      expect(savedPerson!.isDeleted).toBe(false);
      expect(savedPerson!.password).not.toBe('senha123');

      const isPasswordValid = await CryptoService.comparePassword(
        'senha123',
        savedPerson!.password,
      );
      expect(isPasswordValid).toBe(true);

      expect(mockPost).toHaveBeenCalledWith(
        'https://api.compliance.test/cpf/validate',
        { document: '12345678901' },
        { headers: { Authorization: 'Bearer access-token-123' } },
      );
    });

    it('should create person with valid CNPJ', async () => {
      const request: CreatePersonRequest = {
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

      const result = await createPersonUseCase.execute(request);

      expect(result).toBeDefined();
      expect(result.name).toBe('Empresa LTDA');
      expect(result.document).toBe('12345678000195');

      const savedPerson = await personRepository.findOne({
        where: { id: result.id },
      });

      expect(savedPerson).toBeDefined();
      expect(savedPerson!.name).toBe('Empresa LTDA');
      expect(savedPerson!.document).toBe('12345678000195');
      expect(savedPerson!.isDeleted).toBe(false);
      expect(savedPerson!.password).not.toBe('senhaEmpresa123');

      const isPasswordValid = await CryptoService.comparePassword(
        'senhaEmpresa123',
        savedPerson!.password,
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
    it('should throw error when person already exists', async () => {
      await personRepository.save({
        name: 'Conta Existente',
        document: '12345678901',
        password: 'hashedpassword',
        isDeleted: false,
      });

      const request: CreatePersonRequest = {
        name: 'Nova Conta',
        document: '123.456.789-01',
        password: 'password123',
      };

      await expect(createPersonUseCase.execute(request)).rejects.toThrow(
        new AppError('Person already exists'),
      );

      expect(mockPost).not.toHaveBeenCalled();
    });

    it('should throw error when document is invalid', async () => {
      const request: CreatePersonRequest = {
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

      await expect(createPersonUseCase.execute(request)).rejects.toThrow(
        new AppError('Invalid document', 400),
      );

      const personCount = await personRepository.count({
        where: { document: '11111111111' },
      });

      expect(personCount).toBe(0);
    });

    it('should throw error when ComplianceProvider fails', async () => {
      const request: CreatePersonRequest = {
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

      await expect(createPersonUseCase.execute(request)).rejects.toThrow(
        new AppError('Invalid document', 400),
      );

      const personCount = await personRepository.count({
        where: { document: '12345678901' },
      });
      expect(personCount).toBe(0);
    });
  });
});
