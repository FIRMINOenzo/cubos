import { Request, Response, NextFunction } from 'express';
import { Logger } from 'src/utils/logs/logger';
import { AppError } from 'src/utils/errors';

export const errorHandler = (
  err: Error,
  req: Request,
  res: Response,
  next: NextFunction,
): void => {
  const statusCode = err instanceof AppError ? err.statusCode : 500;

  const error =
    err instanceof AppError
      ? err
      : new AppError(err.message, statusCode, {
          message: err.message || 'Erro interno do servidor',
          statusCode,
          timestamp: new Date().toISOString(),
        });

  Logger.error('🚨 Erro capturado:', {
    message: err.message,
    statusCode,
    stack: err.stack,
    url: req.url,
    method: req.method,
    timestamp: new Date().toISOString(),
  });

  res.status(error.statusCode).json(error);
};
