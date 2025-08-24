import 'reflect-metadata';
import { Request, Response, NextFunction } from 'express';
import { container } from 'tsyringe';
import { Person } from '../database/entities';
import { Repository } from 'typeorm';
import { authMiddleware } from './auth.middleware';
import { JwtService, JwtPayload } from '../services';
import { AppError } from '../utils/errors';
import { TOKENS } from '../test/container-test-setup';
import { faker } from '@faker-js/faker';

const mockJwtService = JwtService as jest.Mocked<typeof JwtService>;

describe('Auth Middleware', () => {
  let personRepository: Repository<Person>;
  let mockRequest: Request;
  let mockResponse: Partial<Response>;
  let mockNext: NextFunction;
  let person: Person;
  let validToken: string;
  let validPayload: JwtPayload;

  beforeEach(async () => {
    personRepository = container.resolve(TOKENS.PersonRepository);

    mockRequest = {
      headers: {},
      user: undefined,
    } as any as Request;
    mockResponse = {};
    mockNext = jest.fn().mockClear();

    person = await personRepository.save({
      document: faker.number
        .int({ min: 10000000000, max: 99999999999 })
        .toString(),
      name: faker.person.fullName(),
      password: faker.internet.password(),
      isDeleted: false,
    });

    validPayload = {
      personId: person.id,
      document: person.document,
    };

    validToken = 'mock-jwt-token';
    mockJwtService.verifyToken.mockClear();
    mockJwtService.generateToken.mockClear();
  });

  describe('Success scenarios', () => {
    it('should authenticate with valid token and call next', async () => {
      mockJwtService.verifyToken.mockReturnValue(validPayload);

      mockRequest.headers = {
        authorization: `Bearer ${validToken}`,
      };

      await authMiddleware(mockRequest, mockResponse as Response, mockNext);

      expect(mockRequest.user).toEqual(validPayload);
      expect(mockNext).toHaveBeenCalledWith();
      expect(mockNext).toHaveBeenCalledTimes(1);
      expect(mockJwtService.verifyToken).toHaveBeenCalledWith(validToken);
    });

    it('should work with different valid token formats', async () => {
      const newPayload = {
        personId: person.id,
        document: person.document,
      };
      const newToken = 'another-mock-jwt-token';

      mockJwtService.verifyToken.mockReturnValue(newPayload);

      mockRequest.headers = {
        authorization: `Bearer ${newToken}`,
      };

      await authMiddleware(mockRequest, mockResponse as Response, mockNext);

      expect(mockRequest.user).toEqual(newPayload);
      expect(mockNext).toHaveBeenCalledWith();
      expect(mockJwtService.verifyToken).toHaveBeenCalledWith(newToken);
    });
  });

  describe('Error scenarios', () => {
    it('should fail when authorization header is missing', async () => {
      mockRequest.headers = {};

      await authMiddleware(mockRequest, mockResponse as Response, mockNext);

      expect(mockRequest.user).toBeUndefined();
      expect(mockNext).toHaveBeenCalledWith(
        new AppError('Access token required', 401),
      );
    });

    it('should fail when authorization header is empty', async () => {
      mockRequest.headers = {
        authorization: '',
      };

      await authMiddleware(mockRequest, mockResponse as Response, mockNext);

      expect(mockNext).toHaveBeenCalledWith(
        new AppError('Access token required', 401),
      );
    });

    it('should fail when token format is invalid (no Bearer prefix)', async () => {
      mockRequest.headers = {
        authorization: validToken,
      };

      await authMiddleware(mockRequest, mockResponse as Response, mockNext);

      expect(mockNext).toHaveBeenCalledWith(
        new AppError('Invalid token format', 401),
      );
    });

    it('should fail when token format is invalid (only Bearer)', async () => {
      mockRequest.headers = {
        authorization: 'Bearer',
      };

      await authMiddleware(mockRequest, mockResponse as Response, mockNext);

      expect(mockNext).toHaveBeenCalledWith(
        new AppError('Invalid token format', 401),
      );
    });

    it('should fail when token is invalid/malformed', async () => {
      mockJwtService.verifyToken.mockImplementation(() => {
        throw new Error('Invalid token');
      });

      mockRequest.headers = {
        authorization: 'Bearer invalid-token',
      };

      await authMiddleware(mockRequest, mockResponse as Response, mockNext);

      expect(mockNext).toHaveBeenCalledWith(new AppError('Invalid token', 401));
    });

    it('should fail when token is expired', async () => {
      mockJwtService.verifyToken.mockImplementation(() => {
        throw new Error('Token expired');
      });

      const expiredToken = 'expired-token';

      mockRequest.headers = {
        authorization: `Bearer ${expiredToken}`,
      };

      await authMiddleware(mockRequest, mockResponse as Response, mockNext);

      expect(mockNext).toHaveBeenCalledWith(new AppError('Invalid token', 401));
    });

    it('should fail when person does not exist', async () => {
      const nonExistentPersonPayload = {
        personId: faker.string.uuid(),
        document: faker.string.numeric(11),
      };

      mockJwtService.verifyToken.mockReturnValue(nonExistentPersonPayload);
      const tokenWithNonExistentPerson = 'non-existent-person-token';

      mockRequest.headers = {
        authorization: `Bearer ${tokenWithNonExistentPerson}`,
      };

      await authMiddleware(mockRequest, mockResponse as Response, mockNext);

      expect(mockNext).toHaveBeenCalledWith(
        new AppError('Person not found with informed token', 404),
      );
    });

    it('should fail when person is deleted', async () => {
      await personRepository.update(person.id, { isDeleted: true });

      mockJwtService.verifyToken.mockReturnValue(validPayload);

      mockRequest.headers = {
        authorization: `Bearer ${validToken}`,
      };

      await authMiddleware(mockRequest, mockResponse as Response, mockNext);

      expect(mockNext).toHaveBeenCalledWith(
        new AppError('Person not found with informed token', 404),
      );
    });

    it('should handle JWT verification errors correctly', async () => {
      mockJwtService.verifyToken.mockImplementation(() => {
        throw new Error('Custom JWT error');
      });

      mockRequest.headers = {
        authorization: `Bearer ${validToken}`,
      };

      await authMiddleware(mockRequest, mockResponse as Response, mockNext);

      expect(mockNext).toHaveBeenCalledWith(new AppError('Invalid token', 401));
    });

    it('should handle database errors correctly', async () => {
      mockJwtService.verifyToken.mockReturnValue(validPayload);

      const originalFindOneBy = personRepository.findOneBy;
      personRepository.findOneBy = jest
        .fn()
        .mockRejectedValue(new Error('Database error'));

      mockRequest.headers = {
        authorization: `Bearer ${validToken}`,
      };

      await authMiddleware(mockRequest, mockResponse as Response, mockNext);

      expect(mockNext).toHaveBeenCalledWith(new AppError('Invalid token', 401));

      personRepository.findOneBy = originalFindOneBy;
    });
  });
});
