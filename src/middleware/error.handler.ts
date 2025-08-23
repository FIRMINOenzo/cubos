import { Request, Response, NextFunction } from 'express';
import { Logger } from '../utils/logs/logger';
import { AppError } from '../utils/errors';

export const errorHandler = (
  err: Error,
  req: Request,
  res: Response,
  next: NextFunction,
): void => {
  if (res.headersSent) {
    return next(err);
  }

  const statusCode = err instanceof AppError ? err.statusCode : 500;

  const errorResponse = {
    message: err.message || 'Internal server error',
    statusCode,
    timestamp: new Date().toISOString(),
  };

  Logger.error('Error captured', {
    message: err.message,
    statusCode,
    stack: err.stack,
    url: req.url,
    method: req.method,
    timestamp: new Date().toISOString(),
  });

  res.status(statusCode).json(errorResponse);
};
