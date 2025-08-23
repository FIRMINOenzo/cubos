import { injectable, inject } from 'tsyringe';
import { UseCase } from '../../../utils/use-cases';
import { LoginAccountRequest, TokenResponse } from '../dtos';
import { Repository } from 'typeorm';
import { Account } from '../../../database/entities';
import { AppError } from '../../../utils/errors';
import { CryptoService, JwtService } from '../../../services';
import { TOKENS } from '../../../config/container';

@injectable()
export class LoginAccountUseCase
  implements UseCase<LoginAccountRequest, TokenResponse>
{
  constructor(
    @inject(TOKENS.AccountRepository)
    private readonly accountRepository: Repository<Account>,
  ) {}

  async execute(input: LoginAccountRequest): Promise<TokenResponse> {
    const cleanDocument = input.document.replace(/\D/g, '');

    const account = await this.accountRepository.findOne({
      where: {
        document: cleanDocument,
        isDeleted: false,
      },
    });

    if (!account) {
      throw new AppError('Account not found with informed document', 404, {
        document: cleanDocument,
      });
    }

    const isValidPassword = await CryptoService.comparePassword(
      input.password,
      account.password,
    );

    if (!isValidPassword) {
      throw new AppError('Invalid password', 401, {
        document: cleanDocument,
      });
    }

    const token = JwtService.generateToken({
      accountId: account.id,
      document: account.document,
    });

    return new TokenResponse(token);
  }
}
