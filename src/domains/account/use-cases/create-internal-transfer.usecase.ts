import { injectable, inject } from 'tsyringe';
import { UseCase } from '../../../utils/use-cases';
import { CreateInternalTransferRequest, TransactionResponse } from '../dtos';
import { Repository, DataSource } from 'typeorm';
import {
  Account,
  Transaction,
  TransactionType,
} from '../../../database/entities';
import { AppError } from '../../../utils/errors';
import { TOKENS } from '../../../config/container';
import { JwtPayload } from '../../../services';

@injectable()
export class CreateInternalTransferUseCase
  implements
    UseCase<
      {
        request: CreateInternalTransferRequest;
        accountId: string;
        jwtPayload: JwtPayload;
      },
      TransactionResponse
    >
{
  constructor(
    @inject(TOKENS.DataSource)
    private readonly dataSource: DataSource,
  ) {}

  async execute({
    request,
    accountId,
    jwtPayload,
  }: {
    request: CreateInternalTransferRequest;
    accountId: string;
    jwtPayload: JwtPayload;
  }): Promise<TransactionResponse> {
    if (accountId === request.receiverAccountId) {
      throw new AppError('Cannot transfer to the same account', 400);
    }

    if (request.value === 0) {
      throw new AppError('Transfer value cannot be zero', 400);
    }

    const valueInCents = Math.round(Math.abs(request.value) * 100);
    const isReverseTransfer = request.value < 0;

    return await this.dataSource.transaction(async (manager) => {
      const originAccountId = isReverseTransfer
        ? request.receiverAccountId
        : accountId;
      const destinationAccountId = isReverseTransfer
        ? accountId
        : request.receiverAccountId;

      const [originAccount, destinationAccount] = await Promise.all([
        manager.findOne(Account, {
          where: {
            id: originAccountId,
            personId: jwtPayload.personId,
            isDeleted: false,
          },
        }),
        manager.findOne(Account, {
          where: {
            id: destinationAccountId,
            isDeleted: false,
          },
        }),
      ]);

      if (!originAccount) {
        throw new AppError('Origin account not found or access denied', 404);
      }

      if (!destinationAccount) {
        throw new AppError('Destination account not found', 404);
      }

      const newOriginBalance = originAccount.balance - valueInCents;

      if (newOriginBalance < 0) {
        throw new AppError('Insufficient balance', 400, {
          currentBalance: originAccount.balance / 100,
          requestedValue: Math.abs(request.value),
        });
      }

      const debitTransaction = await manager.save(Transaction, {
        value: -valueInCents,
        description: request.description,
        type: TransactionType.DEBIT,
        accountId: originAccount.id,
      });

      const creditTransaction = await manager.save(Transaction, {
        value: valueInCents,
        description: request.description,
        type: TransactionType.CREDIT,
        accountId: destinationAccount.id,
        linkedTransactionId: debitTransaction.id,
      });

      debitTransaction.linkedTransactionId = creditTransaction.id;
      await manager.save(Transaction, debitTransaction);

      originAccount.balance = newOriginBalance;
      destinationAccount.balance += valueInCents;

      await Promise.all([
        manager.save(originAccount),
        manager.save(destinationAccount),
      ]);

      const responseTransaction = isReverseTransfer
        ? creditTransaction
        : debitTransaction;

      if (isReverseTransfer) {
        const tempValue = responseTransaction.value;
        responseTransaction.value = request.value * 100;
        const result = new TransactionResponse(responseTransaction);
        responseTransaction.value = tempValue;
        return result;
      } else {
        return new TransactionResponse(responseTransaction);
      }
    });
  }
}
