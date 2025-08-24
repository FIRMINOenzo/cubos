import { injectable, inject } from 'tsyringe';
import { UseCase } from '../../../utils/use-cases';
import { CreateTransactionRequest, TransactionResponse } from '../dtos';
import { Repository } from 'typeorm';
import {
  Account,
  Transaction,
  TransactionType,
} from '../../../database/entities';
import { AppError } from '../../../utils/errors';
import { TOKENS } from '../../../config/container';
import { JwtPayload } from '../../../services';

@injectable()
export class CreateTransactionUseCase
  implements
    UseCase<
      {
        request: CreateTransactionRequest;
        accountId: string;
        jwtPayload: JwtPayload;
      },
      TransactionResponse
    >
{
  constructor(
    @inject(TOKENS.AccountRepository)
    private readonly accountRepository: Repository<Account>,
    @inject(TOKENS.TransactionRepository)
    private readonly transactionRepository: Repository<Transaction>,
  ) {}

  async execute({
    request,
    accountId,
    jwtPayload,
  }: {
    request: CreateTransactionRequest;
    accountId: string;
    jwtPayload: JwtPayload;
  }): Promise<TransactionResponse> {
    const account = await this.accountRepository.findOne({
      where: {
        id: accountId,
        personId: jwtPayload.personId,
        isDeleted: false,
      },
    });

    if (!account) {
      throw new AppError('Account not found', 404, {
        accountId,
      });
    }

    const valueInCents = Math.round(request.value * 100);
    const isDebitTransaction = request.value < 0;
    const transactionType = isDebitTransaction
      ? TransactionType.DEBIT
      : TransactionType.CREDIT;

    if (isDebitTransaction) {
      const newBalance = account.balance + valueInCents;
      if (newBalance < 0) {
        throw new AppError('Insufficient balance', 400, {
          currentBalance: account.balance / 100,
          requestedValue: request.value,
        });
      }
    }

    const transaction = await this.transactionRepository.save({
      value: valueInCents,
      description: request.description,
      type: transactionType,
      accountId: account.id,
    });

    account.balance += valueInCents;
    await this.accountRepository.save(account);

    return new TransactionResponse(transaction);
  }
}
