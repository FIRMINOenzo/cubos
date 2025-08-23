import { Request, Response, NextFunction } from 'express';
import { JwtService, JwtPayload } from '../services';
import { AppError } from '../utils/errors';

declare global {
  namespace Express {
    interface Request {
      user?: JwtPayload;
    }
  }
}

export const authMiddleware = (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader) {
      throw new AppError('Token de acesso requerido', 401);
    }

    const token = authHeader.split(' ')[1]; // Remove "Bearer " do início

    if (!token) {
      throw new AppError('Formato de token inválido', 401);
    }

    const decoded = JwtService.verifyToken(token);
    req.user = decoded;

    next();
  } catch (error) {
    if (error instanceof AppError) {
      next(error);
    } else {
      next(new AppError('Token inválido', 401));
    }
  }
};
