import { injectable, inject } from 'tsyringe';
import { UseCase } from '../../../utils/use-cases';
import { AccountResponse } from '../dtos';
import { Repository } from 'typeorm';
import { Account } from '../../../database/entities';
import { TOKENS } from '../../../config/container';
import { JwtPayload } from '../../../services';

@injectable()
export class ListAccountsUseCase
  implements UseCase<{ jwtPayload: JwtPayload }, AccountResponse[]>
{
  constructor(
    @inject(TOKENS.AccountRepository)
    private readonly accountRepository: Repository<Account>,
  ) {}

  async execute({
    jwtPayload,
  }: {
    jwtPayload: JwtPayload;
  }): Promise<AccountResponse[]> {
    const accounts = await this.accountRepository.find({
      where: {
        personId: jwtPayload.personId,
        isDeleted: false,
      },
      order: {
        createdAt: 'DESC',
      },
    });

    return accounts.map((account) => new AccountResponse(account));
  }
}
