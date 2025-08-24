import { Request, Response, NextFunction } from 'express';
import { injectable, inject } from 'tsyringe';
import { ListAllCardsUseCase } from '../domains/account/use-cases/list-all-cards.usecase';
import {
  ListCardsRequest,
  PaginatedCardsResponse,
} from '../domains/account/dtos';
import { TOKENS } from '../config/container';

@injectable()
export class CardController {
  constructor(
    @inject(TOKENS.ListAllCardsUseCase)
    private readonly listAllCardsUseCase: ListAllCardsUseCase,
  ) {}

  listAllCards = async (
    req: Request,
    res: Response<PaginatedCardsResponse>,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const request = new ListCardsRequest();
      request.itemsPerPage = req.query.itemsPerPage
        ? parseInt(req.query.itemsPerPage as string, 10)
        : 10;
      request.currentPage = req.query.currentPage
        ? parseInt(req.query.currentPage as string, 10)
        : 1;

      const result = await this.listAllCardsUseCase.execute({
        request,
        jwtPayload: req.user!,
      });

      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  };
}
