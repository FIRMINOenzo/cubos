import { injectable, inject } from 'tsyringe';
import { UseCase } from '../../../utils/use-cases';
import { TransactionResponse } from '../dtos';
import { DataSource } from 'typeorm';
import {
  Account,
  Transaction,
  TransactionType,
} from '../../../database/entities';
import { AppError } from '../../../utils/errors';
import { TOKENS } from '../../../config/container';
import { JwtPayload } from '../../../services';

@injectable()
export class RevertTransactionUseCase
  implements
    UseCase<
      {
        accountId: string;
        transactionId: string;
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
    accountId,
    transactionId,
    jwtPayload,
  }: {
    accountId: string;
    transactionId: string;
    jwtPayload: JwtPayload;
  }): Promise<TransactionResponse> {
    return await this.dataSource.transaction(async (manager) => {
      const account = await manager.findOne(Account, {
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

      const originalTransaction = await manager.findOne(Transaction, {
        where: {
          id: transactionId,
          accountId: accountId,
        },
        relations: ['linkedTransaction', 'revertedTransaction'],
      });

      if (!originalTransaction) {
        throw new AppError('Transaction not found', 404, {
          transactionId,
        });
      }

      if (originalTransaction.revertedTransactionId) {
        throw new AppError('Transaction already reverted', 400, {
          transactionId,
        });
      }

      const reverseValue = -originalTransaction.value;
      const reverseType =
        originalTransaction.type === TransactionType.CREDIT
          ? TransactionType.DEBIT
          : TransactionType.CREDIT;

      if (reverseType === TransactionType.DEBIT) {
        const newBalance = account.balance + reverseValue;
        if (newBalance < 0) {
          throw new AppError('Insufficient balance for revert', 400, {
            currentBalance: account.balance / 100,
            requiredBalance: Math.abs(reverseValue) / 100,
          });
        }
      }

      let reverseTransaction: Transaction;

      if (originalTransaction.linkedTransactionId) {
        const linkedTransaction = await manager.findOne(Transaction, {
          where: {
            id: originalTransaction.linkedTransactionId,
          },
        });

        if (!linkedTransaction) {
          throw new AppError('Linked transaction not found', 404);
        }

        const linkedAccount = await manager.findOne(Account, {
          where: {
            id: linkedTransaction.accountId,
            isDeleted: false,
          },
        });

        if (!linkedAccount) {
          throw new AppError('Linked account not found', 404);
        }

        const linkedReverseValue = -linkedTransaction.value;

        if (linkedTransaction.type === TransactionType.CREDIT) {
          const newLinkedBalance = linkedAccount.balance + linkedReverseValue;
          if (newLinkedBalance < 0) {
            throw new AppError(
              'Insufficient balance in linked account for revert',
              400,
              {
                linkedAccountId: linkedAccount.id,
                currentBalance: linkedAccount.balance / 100,
                requiredBalance: Math.abs(linkedReverseValue) / 100,
              },
            );
          }
        }

        const debitRevertTransaction = await manager.save(Transaction, {
          value: reverseValue,
          description: `Revert: ${originalTransaction.description}`,
          type: reverseType,
          accountId: originalTransaction.accountId,
          revertedTransactionId: originalTransaction.id,
        });

        const creditRevertTransaction = await manager.save(Transaction, {
          value: linkedReverseValue,
          description: `Revert: ${linkedTransaction.description}`,
          type:
            linkedTransaction.type === TransactionType.CREDIT
              ? TransactionType.DEBIT
              : TransactionType.CREDIT,
          accountId: linkedTransaction.accountId,
          linkedTransactionId: debitRevertTransaction.id,
          revertedTransactionId: linkedTransaction.id,
        });

        debitRevertTransaction.linkedTransactionId = creditRevertTransaction.id;
        await manager.save(Transaction, debitRevertTransaction);

        originalTransaction.revertedTransactionId = debitRevertTransaction.id;
        linkedTransaction.revertedTransactionId = creditRevertTransaction.id;

        await Promise.all([
          manager.save(originalTransaction),
          manager.save(linkedTransaction),
        ]);

        account.balance += reverseValue;
        linkedAccount.balance += linkedReverseValue;

        await Promise.all([manager.save(account), manager.save(linkedAccount)]);

        reverseTransaction = debitRevertTransaction;
      } else {
        reverseTransaction = await manager.save(Transaction, {
          value: reverseValue,
          description: `Revert: ${originalTransaction.description}`,
          type: reverseType,
          accountId: originalTransaction.accountId,
          revertedTransactionId: originalTransaction.id,
        });

        originalTransaction.revertedTransactionId = reverseTransaction.id;
        await manager.save(originalTransaction);

        account.balance += reverseValue;
        await manager.save(account);
      }

      return new TransactionResponse(reverseTransaction);
    });
  }
}
