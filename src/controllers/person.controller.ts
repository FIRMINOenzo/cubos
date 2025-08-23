import { Request, Response, NextFunction } from 'express';
import { injectable, inject } from 'tsyringe';
import { CreatePersonUseCase } from '../domains/person/use-cases/create-person.usecase';
import { LoginPersonUseCase } from '../domains/person/use-cases/login-person.usecase';
import {
  CreatePersonRequest,
  PersonResponse,
  LoginRequest,
  TokenResponse,
} from '../domains/person/dtos';
import { TOKENS } from '../config/container';

@injectable()
export class PersonController {
  constructor(
    @inject(TOKENS.CreatePersonUseCase)
    private readonly createPersonUseCase: CreatePersonUseCase,
    @inject(TOKENS.LoginPersonUseCase)
    private readonly loginPersonUseCase: LoginPersonUseCase,
  ) {}

  createPerson = async (
    req: Request<object, PersonResponse, CreatePersonRequest>,
    res: Response<PersonResponse>,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const createPersonRequest = req.body;

      const result =
        await this.createPersonUseCase.execute(createPersonRequest);

      res.status(201).json(result);
    } catch (error) {
      next(error);
    }
  };

  loginPerson = async (
    req: Request<object, TokenResponse, LoginRequest>,
    res: Response<TokenResponse>,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const loginPersonRequest = req.body;

      const result = await this.loginPersonUseCase.execute(loginPersonRequest);

      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  };
}
