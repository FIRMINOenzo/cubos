import { injectable, inject } from 'tsyringe';
import { UseCase } from '../../../utils/use-cases';
import { BalanceResponse } from '../dtos';
import { Repository } from 'typeorm';
import { Account } from '../../../database/entities';
import { AppError } from '../../../utils/errors';
import { TOKENS } from '../../../config/container';
import { JwtPayload } from '../../../services';

export interface GetAccountBalanceInput {
  accountId: string;
  jwtPayload: JwtPayload;
}

@injectable()
export class GetAccountBalanceUseCase
  implements UseCase<GetAccountBalanceInput, BalanceResponse>
{
  constructor(
    @inject(TOKENS.AccountRepository)
    private readonly accountRepository: Repository<Account>,
  ) {}

  async execute({
    accountId,
    jwtPayload,
  }: GetAccountBalanceInput): Promise<BalanceResponse> {
    const account = await this.accountRepository.findOne({
      where: {
        id: accountId,
        personId: jwtPayload.personId,
        isDeleted: false,
      },
    });

    if (!account) {
      throw new AppError('Account not found', 404);
    }

    return new BalanceResponse(account.balance);
  }
}
