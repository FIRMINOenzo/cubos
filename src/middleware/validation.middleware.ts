import { Request, Response, NextFunction } from 'express';
import { validate } from 'class-validator';
import { plainToClass } from 'class-transformer';
import { AppError } from '../utils/errors';

export function validationMiddleware<T extends object>(
  type: new () => T,
  skipMissingProperties = false,
) {
  return async (req: Request, res: Response, next: NextFunction) => {
    try {
      const dto = plainToClass(type, req.body);
      const errors = await validate(dto, { skipMissingProperties });

      if (errors.length > 0) {
        const errorMessages = errors
          .map((error) => {
            const constraints = error.constraints;
            if (constraints) {
              return Object.values(constraints);
            }
            return [];
          })
          .flat();

        throw new AppError('Invalid input data', 400, {
          validationErrors: errorMessages,
          fields: errors.map((error) => error.property),
        });
      }

      req.body = dto;
      next();
    } catch (error) {
      next(error);
    }
  };
}
