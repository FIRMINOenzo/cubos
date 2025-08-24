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
  (req, res, next) => void authMiddleware(req, res, next),
  (req, res, next) =>
    void container.resolve(AccountController).listAccounts(req, res, next),
);

router.post(
  '/',
  (req, res, next) => void authMiddleware(req, res, next),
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
  (req, res, next) => void authMiddleware(req, res, next),
  (req, res, next) =>
    void container.resolve(AccountController).listAccountCards(req, res, next),
);

router.post(
  '/:accountId/cards',
  (req, res, next) => void authMiddleware(req, res, next),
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
  (req, res, next) => void authMiddleware(req, res, next),
  (req, res, next) =>
    void container
      .resolve(AccountController)
      .listAccountTransactions(req, res, next),
);

router.get(
  '/:accountId/balance',
  (req, res, next) => void authMiddleware(req, res, next),
  (req, res, next) =>
    void container.resolve(AccountController).getAccountBalance(req, res, next),
);

router.post(
  '/:accountId/transactions',
  (req, res, next) => void authMiddleware(req, res, next),
  (req, res, next) =>
    void validationMiddleware<CreateTransactionRequest>(
      CreateTransactionRequest,
    )(req, res, next),
  (req, res, next) =>
    void container.resolve(AccountController).createTransaction(req, res, next),
);

router.post(
  '/:accountId/transactions/internal',
  (req, res, next) => void authMiddleware(req, res, next),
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
  (req, res, next) => void authMiddleware(req, res, next),
  (req, res, next) =>
    void container.resolve(AccountController).revertTransaction(req, res, next),
);

export { router as accountRoutes };
