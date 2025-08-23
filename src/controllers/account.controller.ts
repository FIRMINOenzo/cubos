import { Request, Response, NextFunction } from 'express';
import { injectable, inject } from 'tsyringe';
import { CreateAccountUseCase } from '../domains/account/use-cases/create-account.usecase';
import { LoginAccountUseCase } from '../domains/account/use-cases/login-account.usecase';
import {
  CreateAccountRequest,
  AccountResponse,
  LoginAccountRequest,
  TokenResponse,
} from '../domains/account/dtos';
import { TOKENS } from '../config/container';

@injectable()
export class AccountController {
  constructor(
    @inject(TOKENS.CreateAccountUseCase)
    private readonly createAccountUseCase: CreateAccountUseCase,
    @inject(TOKENS.LoginAccountUseCase)
    private readonly loginAccountUseCase: LoginAccountUseCase,
  ) {}

  createAccount = async (
    req: Request<object, AccountResponse, CreateAccountRequest>,
    res: Response<AccountResponse>,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const createAccountRequest = req.body;

      const result =
        await this.createAccountUseCase.execute(createAccountRequest);

      res.status(201).json(result);
    } catch (error) {
      next(error);
    }
  };

  loginAccount = async (
    req: Request<object, TokenResponse, LoginAccountRequest>,
    res: Response<TokenResponse>,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const loginAccountRequest = req.body;

      const result =
        await this.loginAccountUseCase.execute(loginAccountRequest);

      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  };
}
