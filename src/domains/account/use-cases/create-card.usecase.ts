import { injectable, inject } from 'tsyringe';
import { UseCase } from '../../../utils/use-cases';
import { CardResponse, CreateCardRequest } from '../dtos';
import { Repository } from 'typeorm';
import { Account, Card } from '../../../database/entities';
import { AppError } from '../../../utils/errors';
import { TOKENS } from '../../../config/container';
import { JwtPayload } from '../../../services';

@injectable()
export class CreateCardUseCase
  implements
    UseCase<
      {
        request: CreateCardRequest;
        accountId: string;
        jwtPayload: JwtPayload;
      },
      CardResponse
    >
{
  constructor(
    @inject(TOKENS.CardRepository)
    private readonly cardRepository: Repository<Card>,
    @inject(TOKENS.AccountRepository)
    private readonly accountRepository: Repository<Account>,
  ) {}

  async execute({
    request,
    accountId,
    jwtPayload,
  }: {
    request: CreateCardRequest;
    accountId: string;
    jwtPayload: JwtPayload;
  }): Promise<CardResponse> {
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

    if (request.type === 'physical') {
      const existingPhysicalCard = await this.cardRepository.findOne({
        where: {
          accountId,
          type: 'physical',
          isDeleted: false,
        },
      });

      if (existingPhysicalCard) {
        throw new AppError('Account can only have one physical card', 400);
      }
    }

    const cleanNumber = request.number.replace(/\s+/g, '');

    const createdCard = await this.cardRepository.save({
      type: request.type,
      number: cleanNumber,
      cvv: request.cvv,
      accountId,
      isDeleted: false,
    });

    return new CardResponse(createdCard, false);
  }
}
