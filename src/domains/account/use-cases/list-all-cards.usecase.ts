import { injectable, inject } from 'tsyringe';
import { UseCase } from '../../../utils/use-cases';
import {
  PaginatedCardsResponse,
  ListCardsRequest,
  CardResponse,
} from '../dtos';
import { Repository, In } from 'typeorm';
import { Account, Card } from '../../../database/entities';
import { TOKENS } from '../../../config/container';
import { JwtPayload } from '../../../services';

@injectable()
export class ListAllCardsUseCase
  implements
    UseCase<
      { request: ListCardsRequest; jwtPayload: JwtPayload },
      PaginatedCardsResponse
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
    jwtPayload,
  }: {
    request: ListCardsRequest;
    jwtPayload: JwtPayload;
  }): Promise<PaginatedCardsResponse> {
    const accounts = await this.accountRepository.find({
      where: {
        personId: jwtPayload.personId,
        isDeleted: false,
      },
      select: ['id'],
    });

    const accountIds = accounts.map((account) => account.id);

    if (accountIds.length === 0) {
      return new PaginatedCardsResponse(
        [],
        request.itemsPerPage!,
        request.currentPage!,
      );
    }

    const skip = (request.currentPage! - 1) * request.itemsPerPage!;
    const take = request.itemsPerPage!;

    const cards = await this.cardRepository.find({
      where: {
        accountId: In(accountIds),
        isDeleted: false,
      },
      order: {
        createdAt: 'DESC',
      },
      skip,
      take,
    });

    const cardResponses = cards.map((card) => new CardResponse(card, false));

    return new PaginatedCardsResponse(
      cardResponses,
      request.itemsPerPage!,
      request.currentPage!,
    );
  }
}
