import { Request, Response, NextFunction } from 'express';
import { injectable, inject } from 'tsyringe';
import { CreateAccountUseCase } from '../domains/account/use-cases/create-account.usecase';
import { ListAccountsUseCase } from '../domains/account/use-cases/list-accounts.usecase';
import { CreateCardUseCase } from '../domains/account/use-cases/create-card.usecase';
import { ListAccountCardsUseCase } from '../domains/account/use-cases/list-account-cards.usecase';
import {
  CreateAccountRequest,
  AccountResponse,
  CardResponse,
} from '../domains/account/dtos';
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
  ) {}

  createAccount = async (
    req: Request<object, AccountResponse, CreateAccountRequest>,
    res: Response<AccountResponse>,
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
    res: Response<AccountResponse[]>,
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
    req: Request,
    res: Response<CardResponse>,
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
    req: Request,
    res: Response<CardResponse[]>,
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
}
