import 'reflect-metadata';
import { Request, Response, NextFunction } from 'express';
import { IsString, IsNumber, IsNotEmpty, MinLength } from 'class-validator';
import { validationMiddleware } from './validation.middleware';
import { AppError } from '../utils/errors';

class TestDto {
  @IsString()
  @IsNotEmpty()
  name: string;

  @IsNumber()
  age: number;

  @IsString()
  @MinLength(3)
  username: string;
}

class OptionalTestDto {
  @IsString()
  @IsNotEmpty()
  requiredField: string;

  @IsString()
  optionalField?: string;
}

describe('Validation Middleware', () => {
  let mockRequest: Request;
  let mockResponse: Partial<Response>;
  let mockNext: NextFunction;

  beforeEach(() => {
    mockRequest = {
      body: {},
    } as Request;
    mockResponse = {};
    mockNext = jest.fn().mockClear();
  });

  describe('Success scenarios', () => {
    it('should validate and transform valid data', async () => {
      const middleware = validationMiddleware(TestDto);

      mockRequest.body = {
        name: 'John Doe',
        age: 30,
        username: 'johndoe',
      };

      await middleware(mockRequest, mockResponse as Response, mockNext);

      expect(mockNext).toHaveBeenCalledWith();
      expect(mockNext).toHaveBeenCalledTimes(1);
      expect(mockRequest.body).toBeInstanceOf(TestDto);
      expect(mockRequest.body.name).toBe('John Doe');
      expect(mockRequest.body.age).toBe(30);
      expect(mockRequest.body.username).toBe('johndoe');
    });

    it('should handle skipMissingProperties option', async () => {
      const middleware = validationMiddleware(OptionalTestDto, true);

      mockRequest.body = {
        requiredField: 'test',
      };

      await middleware(mockRequest, mockResponse as Response, mockNext);

      expect(mockNext).toHaveBeenCalledWith();
      expect(mockRequest.body).toBeInstanceOf(OptionalTestDto);
      expect(mockRequest.body.requiredField).toBe('test');
    });

    it('should fail validation for invalid number type', async () => {
      const middleware = validationMiddleware(TestDto);

      mockRequest.body = {
        name: 'Jane Doe',
        age: '25',
        username: 'janedoe',
      };

      await middleware(mockRequest, mockResponse as Response, mockNext);

      expect(mockNext).toHaveBeenCalledWith(expect.any(AppError));

      const error = (mockNext as jest.Mock).mock.calls[0][0] as AppError;
      expect(error.statusCode).toBe(400);
      expect(error.message).toContain('must be a number');
    });
  });

  describe('Error scenarios', () => {
    it('should fail when required field is missing', async () => {
      const middleware = validationMiddleware(TestDto);

      mockRequest.body = {
        age: 30,
        username: 'johndoe',
      };

      await middleware(mockRequest, mockResponse as Response, mockNext);

      expect(mockNext).toHaveBeenCalledWith(expect.any(AppError));

      const error = (mockNext as jest.Mock).mock.calls[0][0] as AppError;
      expect(error.statusCode).toBe(400);
      expect(error.message).toContain('should not be empty');
    });

    it('should fail when field type is invalid', async () => {
      const middleware = validationMiddleware(TestDto);

      mockRequest.body = {
        name: 123,
        age: 'not a number',
        username: 'johndoe',
      };

      await middleware(mockRequest, mockResponse as Response, mockNext);

      expect(mockNext).toHaveBeenCalledWith(expect.any(AppError));

      const error = (mockNext as jest.Mock).mock.calls[0][0] as AppError;
      expect(error.statusCode).toBe(400);
      expect(error.message).toContain('must be a string');
    });

    it('should fail when field does not meet validation constraints', async () => {
      const middleware = validationMiddleware(TestDto);

      mockRequest.body = {
        name: 'John Doe',
        age: 30,
        username: 'jo',
      };

      await middleware(mockRequest, mockResponse as Response, mockNext);

      expect(mockNext).toHaveBeenCalledWith(expect.any(AppError));

      const error = (mockNext as jest.Mock).mock.calls[0][0] as AppError;
      expect(error.statusCode).toBe(400);
      expect(error.message).toContain(
        'must be longer than or equal to 3 characters',
      );
    });

    it('should combine multiple validation errors', async () => {
      const middleware = validationMiddleware(TestDto);

      mockRequest.body = {
        name: '',
        age: 'invalid',
        username: 'x',
      };

      await middleware(mockRequest, mockResponse as Response, mockNext);

      expect(mockNext).toHaveBeenCalledWith(expect.any(AppError));

      const error = (mockNext as jest.Mock).mock.calls[0][0] as AppError;
      expect(error.statusCode).toBe(400);
      expect(error.message).toContain('should not be empty');
      expect(error.message).toContain(
        'must be longer than or equal to 3 characters',
      );
    });

    it('should handle empty request body', async () => {
      const middleware = validationMiddleware(TestDto);

      mockRequest.body = {};

      await middleware(mockRequest, mockResponse as Response, mockNext);

      expect(mockNext).toHaveBeenCalledWith(expect.any(AppError));
    });

    it('should handle null request body', async () => {
      const middleware = validationMiddleware(TestDto);

      mockRequest.body = null;

      await middleware(mockRequest, mockResponse as Response, mockNext);

      expect(mockNext).toHaveBeenCalledWith(expect.any(Error));
    });
  });

  describe('Exception handling', () => {
    it('should handle transformation errors', async () => {
      const middleware = validationMiddleware(TestDto);

      const originalPlainToClass = require('class-transformer').plainToClass;
      const mockPlainToClass = jest.fn().mockImplementation(() => {
        throw new Error('Transformation error');
      });

      require('class-transformer').plainToClass = mockPlainToClass;

      mockRequest.body = {
        name: 'John Doe',
        age: 30,
        username: 'johndoe',
      };

      await middleware(mockRequest, mockResponse as Response, mockNext);

      expect(mockNext).toHaveBeenCalledWith(expect.any(Error));

      require('class-transformer').plainToClass = originalPlainToClass;
    });

    it('should handle validation function errors', async () => {
      const middleware = validationMiddleware(TestDto);

      const originalValidate = require('class-validator').validate;
      const mockValidate = jest
        .fn()
        .mockRejectedValue(new Error('Validation service error'));

      require('class-validator').validate = mockValidate;

      mockRequest.body = {
        name: 'John Doe',
        age: 30,
        username: 'johndoe',
      };

      await middleware(mockRequest, mockResponse as Response, mockNext);

      expect(mockNext).toHaveBeenCalledWith(expect.any(Error));

      require('class-validator').validate = originalValidate;
    });
  });

  describe('Edge cases', () => {
    it('should fail with unknown values in validation', async () => {
      class EmptyDto {
        dummy?: string;
      }

      const middleware = validationMiddleware(EmptyDto);

      mockRequest.body = {
        unknownField: 'value',
      };

      await middleware(mockRequest, mockResponse as Response, mockNext);

      expect(mockNext).toHaveBeenCalledWith(expect.any(Error));
    });

    it('should preserve other request properties', async () => {
      const middleware = validationMiddleware(TestDto);

      mockRequest.params = { id: '123' };
      mockRequest.query = { page: '1' };

      mockRequest.body = {
        name: 'John Doe',
        age: 30,
        username: 'johndoe',
      };

      await middleware(mockRequest, mockResponse as Response, mockNext);

      expect(mockNext).toHaveBeenCalledWith();
      expect(mockRequest.params).toEqual({ id: '123' });
      expect(mockRequest.query).toEqual({ page: '1' });
    });
  });
});
