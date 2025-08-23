import { injectable, inject } from 'tsyringe';
import { UseCase } from '../../../utils/use-cases';
import { CardResponse } from '../dtos';
import { Repository } from 'typeorm';
import { Account, Card } from '../../../database/entities';
import { AppError } from '../../../utils/errors';
import { TOKENS } from '../../../config/container';
import { JwtPayload } from '../../../services';

@injectable()
export class ListAccountCardsUseCase
  implements
    UseCase<{ accountId: string; jwtPayload: JwtPayload }, CardResponse[]>
{
  constructor(
    @inject(TOKENS.CardRepository)
    private readonly cardRepository: Repository<Card>,
    @inject(TOKENS.AccountRepository)
    private readonly accountRepository: Repository<Account>,
  ) {}

  async execute({
    accountId,
    jwtPayload,
  }: {
    accountId: string;
    jwtPayload: JwtPayload;
  }): Promise<CardResponse[]> {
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

    const cards = await this.cardRepository.find({
      where: {
        accountId,
        isDeleted: false,
      },
      order: {
        createdAt: 'DESC',
      },
    });

    return cards.map((card) => new CardResponse(card, true));
  }
}
