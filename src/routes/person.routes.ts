import { Router } from 'express';
import { container } from 'tsyringe';
import type { Router as ExpressRouter } from 'express';
import { PersonController } from '../controllers/person.controller';
import { validationMiddleware } from '../middleware/validation.middleware';
import { CreatePersonRequest } from '../domains/person/dtos';

const router: ExpressRouter = Router();

router.post(
  '/',
  (req, res, next) =>
    void validationMiddleware<CreatePersonRequest>(CreatePersonRequest)(
      req,
      res,
      next,
    ),
  (req, res, next) =>
    void container.resolve(PersonController).createPerson(req, res, next),
);

export { router as personRoutes };
