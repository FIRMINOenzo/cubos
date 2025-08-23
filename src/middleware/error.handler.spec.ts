/* eslint-disable @typescript-eslint/unbound-method */
/* eslint-disable @typescript-eslint/no-unsafe-assignment */
import { Request, Response, NextFunction } from 'express';
import { errorHandler } from './error.handler';
import { AppError } from '../utils/errors';
import { Logger } from '../utils/logs/logger';

jest.mock('../utils/logs/logger', () => ({
  Logger: {
    error: jest.fn(),
  },
}));

describe('errorHandler', () => {
  let mockRequest: Partial<Request>;
  let mockResponse: Partial<Response>;
  let mockNext: NextFunction;
  let mockStatus: jest.Mock;
  let mockJson: jest.Mock;

  beforeEach(() => {
    jest.clearAllMocks();

    mockRequest = {
      url: '/test-endpoint',
      method: 'POST',
    };

    mockStatus = jest.fn().mockReturnThis();
    mockJson = jest.fn();

    mockResponse = {
      status: mockStatus,
      json: mockJson,
    };

    mockNext = jest.fn();
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('when receives an AppError instance', () => {
    it('should use the AppError statusCode and return formatted response', () => {
      const customError = new AppError('Erro personalizado', 422, {
        field: 'email',
        value: 'invalid',
      });

      errorHandler(
        customError,
        mockRequest as Request,
        mockResponse as Response,
        mockNext,
      );

      expect(mockStatus).toHaveBeenCalledWith(422);
      expect(mockJson).toHaveBeenCalledWith({
        message: 'Erro personalizado',
        statusCode: 422,
        timestamp: expect.any(String),
      });
    });

    it('should log the error correctly', () => {
      const customError = new AppError('Erro de validação', 400);
      customError.stack = 'Error stack trace';

      errorHandler(
        customError,
        mockRequest as Request,
        mockResponse as Response,
        mockNext,
      );

      expect(Logger.error).toHaveBeenCalledWith('Error captured', {
        message: 'Erro de validação',
        statusCode: 400,
        stack: 'Error stack trace',
        url: '/test-endpoint',
        method: 'POST',
        timestamp: expect.any(String),
      });
    });
  });

  describe('when receives a standard Error', () => {
    it('should return formatted response with statusCode 500', () => {
      const standardError = new Error('Erro padrão do sistema');

      errorHandler(
        standardError,
        mockRequest as Request,
        mockResponse as Response,
        mockNext,
      );

      expect(mockResponse.status).toHaveBeenCalledWith(500);
      expect(mockJson).toHaveBeenCalledWith({
        message: 'Erro padrão do sistema',
        statusCode: 500,
        timestamp: expect.any(String),
      });
    });

    it('should use the default message when the error has no message', () => {
      const errorWithoutMessage = new Error();
      errorWithoutMessage.message = '';

      errorHandler(
        errorWithoutMessage,
        mockRequest as Request,
        mockResponse as Response,
        mockNext,
      );

      expect(mockJson).toHaveBeenCalledWith({
        message: 'Internal server error',
        statusCode: 500,
        timestamp: expect.any(String),
      });
    });

    it('should log the standard error correctly', () => {
      const standardError = new Error('Sistema indisponível');
      standardError.stack = 'Error: Sistema indisponível\n    at test.js:1:1';

      errorHandler(
        standardError,
        mockRequest as Request,
        mockResponse as Response,
        mockNext,
      );

      expect(Logger.error).toHaveBeenCalledWith('Error captured', {
        message: 'Sistema indisponível',
        statusCode: 500,
        stack: 'Error: Sistema indisponível\n    at test.js:1:1',
        url: '/test-endpoint',
        method: 'POST',
        timestamp: expect.any(String),
      });
    });
  });

  describe('handling different types of requests', () => {
    it('should work with different URLs and HTTP methods', () => {
      const error = new Error('Erro de teste');
      mockRequest.url = '/api/users/123';
      mockRequest.method = 'DELETE';

      errorHandler(
        error,
        mockRequest as Request,
        mockResponse as Response,
        mockNext,
      );

      expect(Logger.error).toHaveBeenCalledWith(
        'Error captured',
        expect.objectContaining({
          url: '/api/users/123',
          method: 'DELETE',
        }),
      );
    });

    it('should work even when the request has no URL or method', () => {
      const error = new Error('Erro sem request completo');
      const incompleteRequest = {} as Request;

      errorHandler(
        error,
        incompleteRequest,
        mockResponse as Response,
        mockNext,
      );

      expect(Logger.error).toHaveBeenCalledWith(
        'Error captured',
        expect.objectContaining({
          url: undefined,
          method: undefined,
        }),
      );
      expect(mockStatus).toHaveBeenCalledWith(500);
    });
  });

  describe('edge cases', () => {
    it('should handle error without stack trace', () => {
      const errorWithoutStack = new Error('Erro sem stack');
      delete errorWithoutStack.stack;

      errorHandler(
        errorWithoutStack,
        mockRequest as Request,
        mockResponse as Response,
        mockNext,
      );

      expect(Logger.error).toHaveBeenCalledWith(
        'Error captured',
        expect.objectContaining({
          stack: undefined,
        }),
      );
    });

    it('should work with AppError that has a custom statusCode', () => {
      const customAppError = new AppError('Não autorizado', 401, {
        reason: 'Token inválido',
      });

      errorHandler(
        customAppError,
        mockRequest as Request,
        mockResponse as Response,
        mockNext,
      );

      expect(mockStatus).toHaveBeenCalledWith(401);
      expect(Logger.error).toHaveBeenCalledWith(
        'Error captured',
        expect.objectContaining({
          statusCode: 401,
        }),
      );
    });

    it('should return formatted response from AppError', () => {
      const originalError = new AppError('Erro original', 403, {
        permission: 'admin',
        resource: 'users',
      });

      errorHandler(
        originalError,
        mockRequest as Request,
        mockResponse as Response,
        mockNext,
      );

      expect(mockStatus).toHaveBeenCalledWith(403);
      expect(mockJson).toHaveBeenCalledWith({
        message: 'Erro original',
        statusCode: 403,
        timestamp: expect.any(String),
      });
    });

    it('should call next() when headers are already sent', () => {
      const error = new Error('Erro após headers enviados');

      // Mock headersSent como true
      mockResponse.headersSent = true;

      errorHandler(
        error,
        mockRequest as Request,
        mockResponse as Response,
        mockNext,
      );

      // Deve chamar next() e não tentar responder
      expect(mockNext).toHaveBeenCalledWith(error);
      expect(mockStatus).not.toHaveBeenCalled();
      expect(mockJson).not.toHaveBeenCalled();
    });
  });
});
