import { Router } from 'express';
import { container } from 'tsyringe';
import type { Router as ExpressRouter } from 'express';
import { AccountController } from '../controllers/account.controller';
import { validationMiddleware } from '../middleware/validation.middleware';
import { authMiddleware } from '../middleware/auth.middleware';
import {
  CreateAccountRequest,
  CreateCardRequest,
  CreateTransactionRequest,
  CreateInternalTransferRequest,
} from '../domains/account/dtos';

const router: ExpressRouter = Router();

router.get(
  '/',
  authMiddleware,
  (req, res, next) =>
    void container.resolve(AccountController).listAccounts(req, res, next),
);

router.post(
  '/',
  authMiddleware,
  (req, res, next) =>
    void validationMiddleware<CreateAccountRequest>(CreateAccountRequest)(
      req,
      res,
      next,
    ),
  (req, res, next) =>
    void container.resolve(AccountController).createAccount(req, res, next),
);

router.get(
  '/:accountId/cards',
  authMiddleware,
  (req, res, next) =>
    void container.resolve(AccountController).listAccountCards(req, res, next),
);

router.post(
  '/:accountId/cards',
  authMiddleware,
  (req, res, next) =>
    void validationMiddleware<CreateCardRequest>(CreateCardRequest)(
      req,
      res,
      next,
    ),
  (req, res, next) =>
    void container.resolve(AccountController).createCard(req, res, next),
);

router.get(
  '/:accountId/transactions',
  authMiddleware,
  (req, res, next) =>
    void container
      .resolve(AccountController)
      .listAccountTransactions(req, res, next),
);

router.get(
  '/:accountId/balance',
  authMiddleware,
  (req, res, next) =>
    void container.resolve(AccountController).getAccountBalance(req, res, next),
);

router.post(
  '/:accountId/transactions',
  authMiddleware,
  (req, res, next) =>
    void validationMiddleware<CreateTransactionRequest>(
      CreateTransactionRequest,
    )(req, res, next),
  (req, res, next) =>
    void container.resolve(AccountController).createTransaction(req, res, next),
);

router.post(
  '/:accountId/transactions/internal',
  authMiddleware,
  (req, res, next) =>
    void validationMiddleware<CreateInternalTransferRequest>(
      CreateInternalTransferRequest,
    )(req, res, next),
  (req, res, next) =>
    void container
      .resolve(AccountController)
      .createInternalTransfer(req, res, next),
);

router.post(
  '/:accountId/transactions/:transactionId/revert',
  authMiddleware,
  (req, res, next) =>
    void container.resolve(AccountController).revertTransaction(req, res, next),
);

export { router as accountRoutes };
