import { injectable, inject } from 'tsyringe';
import { UseCase } from '../../../utils/use-cases';
import {
  PaginatedCardsResponse,
  ListCardsRequest,
  CardResponse,
} from '../dtos';
import { Repository } from 'typeorm';
import { Card } from '../../../database/entities';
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
  ) {}

  async execute({
    request,
    jwtPayload,
  }: {
    request: ListCardsRequest;
    jwtPayload: JwtPayload;
  }): Promise<PaginatedCardsResponse> {
    const skip = (request.currentPage - 1) * request.itemsPerPage;
    const take = request.itemsPerPage;

    const cards = await this.cardRepository
      .createQueryBuilder('card')
      .innerJoin('card.account', 'account')
      .where('account.personId = :personId', { personId: jwtPayload.personId })
      .andWhere('account.isDeleted = :accountDeleted', {
        accountDeleted: false,
      })
      .andWhere('card.isDeleted = :cardDeleted', { cardDeleted: false })
      .orderBy('card.createdAt', 'DESC')
      .skip(skip)
      .take(take)
      .getMany();

    const cardResponses = cards.map((card) => new CardResponse(card, false));

    return new PaginatedCardsResponse(
      cardResponses,
      request.itemsPerPage,
      request.currentPage,
    );
  }
}
