import { Request, Response, NextFunction } from 'express';
import { injectable, inject } from 'tsyringe';
import { CreateAccountUseCase } from '../domains/account/use-cases/create-account.usecase';
import { CreateAccountRequest, AccountResponse } from '../domains/account/dtos';
import { TOKENS } from '../config/container';

@injectable()
export class AccountController {
  constructor(
    @inject(TOKENS.CreateAccountUseCase)
    private readonly createAccountUseCase: CreateAccountUseCase,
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
}
