import { Request, Response, NextFunction } from 'express';
import { JwtService } from '../services';
import { AppError } from '../utils/errors';
import { container } from 'tsyringe';
import { TOKENS } from '../config/container';
import { Repository } from 'typeorm';
import { Person } from 'src/database/entities';

export const authMiddleware = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader) {
      throw new AppError('Access token required', 401);
    }

    const token = authHeader.split(' ')[1];

    if (!token) {
      throw new AppError('Invalid token format', 401);
    }

    const decoded = JwtService.verifyToken(token);

    const personRepository = container.resolve<Repository<Person>>(
      TOKENS.PersonRepository,
    );

    const person = await personRepository.findOneBy({
      id: decoded.personId,
      isDeleted: false,
    });

    if (!person) {
      throw new AppError('Person not found with informed token', 404);
    }

    req.user = decoded;

    next();
  } catch (error) {
    if (error instanceof AppError) {
      next(error);
    } else {
      next(new AppError('Invalid token', 401));
    }
  }
};
