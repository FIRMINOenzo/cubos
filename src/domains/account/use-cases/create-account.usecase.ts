import { injectable, inject } from 'tsyringe';
import { UseCase } from '../../../utils/use-cases';
import { AccountResponse, CreateAccountRequest } from '../dtos';
import { Repository } from 'typeorm';
import { Account } from '../../../database/entities';
import { AppError } from '../../../utils/errors';
import { TOKENS } from '../../../config/container';
import { JwtPayload } from '../../../services';

export interface CreateAccountInput {
  request: CreateAccountRequest;
  personId: string;
}

@injectable()
export class CreateAccountUseCase
  implements
    UseCase<
      { request: CreateAccountRequest; jwtPayload: JwtPayload },
      AccountResponse
    >
{
  constructor(
    @inject(TOKENS.AccountRepository)
    private readonly accountRepository: Repository<Account>,
  ) {}

  async execute({
    request,
    jwtPayload,
  }: {
    request: CreateAccountRequest;
    jwtPayload: JwtPayload;
  }): Promise<AccountResponse> {
    const existingAccount = await this.accountRepository.existsBy({
      account: request.account,
      isDeleted: false,
    });

    if (existingAccount) {
      throw new AppError('Account number must be unique', 400, {
        account: request.account,
      });
    }

    const createdAccount = await this.accountRepository.save({
      branch: request.branch,
      account: request.account,
      personId: jwtPayload.personId,
      isDeleted: false,
    });

    return new AccountResponse(createdAccount);
  }
}
