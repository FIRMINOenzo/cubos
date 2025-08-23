import { Router } from 'express';
import { container } from 'tsyringe';
import type { Router as ExpressRouter } from 'express';
import { AccountController } from '../controllers/account.controller';
import { validationMiddleware } from '../middleware/validation.middleware';
import { LoginAccountRequest } from '../domains/account/dtos';

const router: ExpressRouter = Router();

router.post(
  '/',
  (req, res, next) =>
    void validationMiddleware<LoginAccountRequest>(LoginAccountRequest)(
      req,
      res,
      next,
    ),
  (req, res, next) =>
    void container.resolve(AccountController).loginAccount(req, res, next),
);

export { router as loginRoutes };
