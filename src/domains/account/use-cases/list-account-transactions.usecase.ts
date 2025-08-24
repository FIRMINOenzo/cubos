import { injectable, inject } from 'tsyringe';
import { UseCase } from '../../../utils/use-cases';
import {
  ListTransactionsRequest,
  PaginatedTransactionsResponse,
  TransactionResponse,
} from '../dtos';
import { Repository } from 'typeorm';
import { Account, Transaction } from '../../../database/entities';
import { AppError } from '../../../utils/errors';
import { TOKENS } from '../../../config/container';
import { JwtPayload } from '../../../services';

export interface ListAccountTransactionsInput {
  request: ListTransactionsRequest;
  accountId: string;
  jwtPayload: JwtPayload;
}

@injectable()
export class ListAccountTransactionsUseCase
  implements
    UseCase<ListAccountTransactionsInput, PaginatedTransactionsResponse>
{
  constructor(
    @inject(TOKENS.TransactionRepository)
    private readonly transactionRepository: Repository<Transaction>,
    @inject(TOKENS.AccountRepository)
    private readonly accountRepository: Repository<Account>,
  ) {}

  async execute({
    request,
    accountId,
    jwtPayload,
  }: ListAccountTransactionsInput): Promise<PaginatedTransactionsResponse> {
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

    const skip =
      (Number(request.currentPage) - 1) * Number(request.itemsPerPage);

    const queryBuilder = this.transactionRepository
      .createQueryBuilder('transaction')
      .where('transaction.accountId = :accountId', { accountId })
      .orderBy('transaction.createdAt', 'DESC')
      .skip(skip)
      .take(request.itemsPerPage);

    if (request.type) {
      queryBuilder.andWhere('transaction.type = :type', { type: request.type });
    }

    const transactions = await queryBuilder.getMany();

    const transactionResponses = transactions.map(
      (transaction) => new TransactionResponse(transaction),
    );

    return new PaginatedTransactionsResponse(
      transactionResponses,
      request.itemsPerPage,
      request.currentPage,
    );
  }
}
