import { Request, Response, NextFunction } from 'express';
import { injectable, inject } from 'tsyringe';
import { CreateAccountUseCase } from '../domains/account/use-cases/create-account.usecase';
import { ListAccountsUseCase } from '../domains/account/use-cases/list-accounts.usecase';
import { CreateCardUseCase } from '../domains/account/use-cases/create-card.usecase';
import { ListAccountCardsUseCase } from '../domains/account/use-cases/list-account-cards.usecase';
import { CreateTransactionUseCase } from '../domains/account/use-cases/create-transaction.usecase';
import { CreateInternalTransferUseCase } from '../domains/account/use-cases/create-internal-transfer.usecase';
import { ListAccountTransactionsUseCase } from '../domains/account/use-cases/list-account-transactions.usecase';
import { GetAccountBalanceUseCase } from '../domains/account/use-cases/get-account-balance.usecase';
import { RevertTransactionUseCase } from '../domains/account/use-cases/revert-transaction.usecase';
import {
  CreateAccountRequest,
  CreateCardRequest,
  CreateInternalTransferRequest,
  CreateTransactionRequest,
  ListTransactionsRequest,
} from '../domains/account/dtos';
import { TransactionType } from '../database/entities';
import { TOKENS } from '../config/container';

@injectable()
export class AccountController {
  constructor(
    @inject(TOKENS.CreateAccountUseCase)
    private readonly createAccountUseCase: CreateAccountUseCase,
    @inject(TOKENS.ListAccountsUseCase)
    private readonly listAccountsUseCase: ListAccountsUseCase,
    @inject(TOKENS.CreateCardUseCase)
    private readonly createCardUseCase: CreateCardUseCase,
    @inject(TOKENS.ListAccountCardsUseCase)
    private readonly listAccountCardsUseCase: ListAccountCardsUseCase,
    @inject(TOKENS.CreateTransactionUseCase)
    private readonly createTransactionUseCase: CreateTransactionUseCase,
    @inject(TOKENS.CreateInternalTransferUseCase)
    private readonly createInternalTransferUseCase: CreateInternalTransferUseCase,
    @inject(TOKENS.ListAccountTransactionsUseCase)
    private readonly listAccountTransactionsUseCase: ListAccountTransactionsUseCase,
    @inject(TOKENS.GetAccountBalanceUseCase)
    private readonly getAccountBalanceUseCase: GetAccountBalanceUseCase,
    @inject(TOKENS.RevertTransactionUseCase)
    private readonly revertTransactionUseCase: RevertTransactionUseCase,
  ) {}

  createAccount = async (
    req: Request<object, object, CreateAccountRequest>,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const createAccountRequest = req.body;

      const result = await this.createAccountUseCase.execute({
        request: createAccountRequest,
        jwtPayload: req.user!,
      });

      res.status(201).json(result);
    } catch (error) {
      next(error);
    }
  };

  listAccounts = async (
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const result = await this.listAccountsUseCase.execute({
        jwtPayload: req.user!,
      });

      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  };

  createCard = async (
    req: Request<{ accountId: string }, object, CreateCardRequest>,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const { accountId } = req.params;
      const createCardRequest = req.body;

      const result = await this.createCardUseCase.execute({
        request: createCardRequest,
        accountId,
        jwtPayload: req.user!,
      });

      res.status(201).json(result);
    } catch (error) {
      next(error);
    }
  };

  listAccountCards = async (
    req: Request<{ accountId: string }>,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const { accountId } = req.params;

      const result = await this.listAccountCardsUseCase.execute({
        accountId,
        jwtPayload: req.user!,
      });

      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  };

  createTransaction = async (
    req: Request<{ accountId: string }, object, CreateTransactionRequest>,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const { accountId } = req.params;
      const createTransactionRequest = req.body;

      const result = await this.createTransactionUseCase.execute({
        request: createTransactionRequest,
        accountId,
        jwtPayload: req.user!,
      });

      res.status(201).json(result);
    } catch (error) {
      next(error);
    }
  };

  createInternalTransfer = async (
    req: Request<{ accountId: string }, object, CreateInternalTransferRequest>,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const { accountId } = req.params;
      const createInternalTransferRequest = req.body;

      const result = await this.createInternalTransferUseCase.execute({
        request: createInternalTransferRequest,
        accountId,
        jwtPayload: req.user!,
      });

      res.status(201).json(result);
    } catch (error) {
      next(error);
    }
  };

  listAccountTransactions = async (
    req: Request<{ accountId: string }, object, ListTransactionsRequest>,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const { accountId } = req.params;
      const request = new ListTransactionsRequest();
      request.itemsPerPage = req.query.itemsPerPage
        ? parseInt(req.query.itemsPerPage as string, 10)
        : 10;
      request.currentPage = req.query.currentPage
        ? parseInt(req.query.currentPage as string, 10)
        : 1;
      request.type = req.query.type as TransactionType | undefined;

      const result = await this.listAccountTransactionsUseCase.execute({
        request,
        accountId,
        jwtPayload: req.user!,
      });

      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  };

  getAccountBalance = async (
    req: Request<{ accountId: string }>,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const { accountId } = req.params;

      const result = await this.getAccountBalanceUseCase.execute({
        accountId,
        jwtPayload: req.user!,
      });

      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  };

  revertTransaction = async (
    req: Request<{ accountId: string; transactionId: string }>,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const { accountId, transactionId } = req.params;

      const result = await this.revertTransactionUseCase.execute({
        accountId,
        transactionId,
        jwtPayload: req.user!,
      });

      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  };
}
