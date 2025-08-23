import 'reflect-metadata';
import { container } from 'tsyringe';
import { Person } from '../../../database/entities';
import { Repository } from 'typeorm';
import { AppError } from '../../../utils/errors/app.error';
import { CreatePersonRequest } from '../dtos/create-person.request';
import { CreatePersonUseCase } from './create-person.usecase';
import { CryptoService } from '../../../services/crypto.service';
import { TOKENS } from '../../../test/container-test-setup';
import { mockedAxios } from '../../../test/jest-mocks';
import { faker } from '@faker-js/faker';

describe('Create Person Use Case', () => {
  let createPersonUseCase: CreatePersonUseCase;
  let personRepository: Repository<Person>;
  let mockPost: jest.MockedFunction<typeof mockedAxios.post>;

  beforeEach(async () => {
    createPersonUseCase = container.resolve(TOKENS.CreatePersonUseCase);
    personRepository = container.resolve(TOKENS.PersonRepository);

    // eslint-disable-next-line @typescript-eslint/unbound-method
    mockPost = mockedAxios.post;
  });

  describe('Success scenarios', () => {
    it('should create person with valid CPF', async () => {
      const request: CreatePersonRequest = {
        name: faker.person.fullName(),
        document: faker.string.numeric(11),
        password: faker.internet.password(),
      };

      const mockCodeResponse = {
        data: {
          success: true,
          data: {
            userId: faker.string.uuid(),
            authCode: faker.string.uuid(),
          },
        },
      };

      const mockTokenResponse = {
        data: {
          success: true,
          data: {
            idToken: faker.string.uuid(),
            accessToken: faker.string.uuid(),
            refreshToken: faker.string.uuid(),
          },
        },
      };

      const mockValidateResponse = {
        data: {
          success: true,
          data: {
            document: request.document,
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
      expect(result.name).toBe(request.name);
      expect(result.document).toBe(request.document);
      expect(result.id).toBeDefined();
      expect(result.createdAt).toBeInstanceOf(Date);
      expect(result.updatedAt).toBeInstanceOf(Date);

      const savedPerson = await personRepository.findOne({
        where: { id: result.id },
      });

      expect(savedPerson).toBeDefined();
      expect(savedPerson!.name).toBe(request.name);
      expect(savedPerson!.document).toBe(request.document);
      expect(savedPerson!.isDeleted).toBe(false);
      expect(savedPerson!.password).not.toBe(request.password);

      const isPasswordValid = await CryptoService.comparePassword(
        request.password,
        savedPerson!.password,
      );
      expect(isPasswordValid).toBe(true);

      expect(mockPost).toHaveBeenCalledWith(
        'https://api.compliance.test/cpf/validate',
        { document: request.document },
        {
          headers: {
            Authorization: `Bearer ${mockTokenResponse.data.data.accessToken}`,
          },
        },
      );
    });

    it('should create person with valid CNPJ', async () => {
      const request: CreatePersonRequest = {
        name: faker.company.name(),
        document: faker.string.numeric(14),
        password: faker.internet.password(),
      };

      const mockCodeResponse = {
        data: {
          success: true,
          data: {
            userId: faker.string.uuid(),
            authCode: faker.string.uuid(),
          },
        },
      };

      const mockTokenResponse = {
        data: {
          success: true,
          data: {
            idToken: faker.string.uuid(),
            accessToken: faker.string.uuid(),
            refreshToken: faker.string.uuid(),
          },
        },
      };

      const mockValidateResponse = {
        data: {
          success: true,
          data: {
            document: request.document,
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
      expect(result.name).toBe(request.name);
      expect(result.document).toBe(request.document);

      const savedPerson = await personRepository.findOne({
        where: { id: result.id },
      });

      expect(savedPerson).toBeDefined();
      expect(savedPerson!.name).toBe(request.name);
      expect(savedPerson!.document).toBe(request.document);
      expect(savedPerson!.isDeleted).toBe(false);
      expect(savedPerson!.password).not.toBe(request.password);

      const isPasswordValid = await CryptoService.comparePassword(
        request.password,
        savedPerson!.password,
      );
      expect(isPasswordValid).toBe(true);

      expect(mockPost).toHaveBeenCalledWith(
        'https://api.compliance.test/cnpj/validate',
        { document: request.document },
        {
          headers: {
            Authorization: `Bearer ${mockTokenResponse.data.data.accessToken}`,
          },
        },
      );
    });
  });

  describe('Error scenarios', () => {
    it('should throw error when person already exists', async () => {
      const document = faker.string.numeric(11);

      await personRepository.save({
        name: faker.person.fullName(),
        document,
        password: await CryptoService.hashPassword(faker.internet.password()),
        isDeleted: false,
      });

      const request: CreatePersonRequest = {
        name: faker.person.fullName(),
        document,
        password: faker.internet.password(),
      };

      await expect(createPersonUseCase.execute(request)).rejects.toThrow(
        new AppError('Person already exists'),
      );

      expect(mockPost).not.toHaveBeenCalled();
    });

    it('should throw error when document is invalid', async () => {
      const request: CreatePersonRequest = {
        name: faker.person.fullName(),
        document: 'invalid-document',
        password: faker.internet.password(),
      };

      const mockCodeResponse = {
        data: {
          success: true,
          data: {
            userId: faker.string.uuid(),
            authCode: faker.string.uuid(),
          },
        },
      };

      const mockTokenResponse = {
        data: {
          success: true,
          data: {
            idToken: faker.string.uuid(),
            accessToken: faker.string.uuid(),
            refreshToken: faker.string.uuid(),
          },
        },
      };

      const mockValidateResponse = {
        data: {
          success: true,
          data: {
            document: request.document,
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
        where: { document: request.document },
      });

      expect(personCount).toBe(0);
    });

    it('should throw error when ComplianceProvider fails', async () => {
      const request: CreatePersonRequest = {
        name: faker.person.fullName(),
        document: faker.string.numeric(11),
        password: faker.internet.password(),
      };

      const mockCodeResponse = {
        data: {
          success: true,
          data: {
            userId: faker.string.uuid(),
            authCode: faker.string.uuid(),
          },
        },
      };

      const mockTokenResponse = {
        data: {
          success: true,
          data: {
            idToken: faker.string.uuid(),
            accessToken: faker.string.uuid(),
            refreshToken: faker.string.uuid(),
          },
        },
      };

      const mockValidateResponse = {
        data: {
          success: false,
          data: {
            document: request.document,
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
        where: { document: request.document },
      });
      expect(personCount).toBe(0);
    });
  });
});
