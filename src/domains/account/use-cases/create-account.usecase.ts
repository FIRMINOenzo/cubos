import { injectable, inject } from 'tsyringe';
import { UseCase } from '../../../utils/use-cases';
import { AccountResponse, CreateAccountRequest } from '../dtos';
import { Repository } from 'typeorm';
import { Account } from '../../../database/entities';
import { AppError } from '../../../utils/errors';
import { CryptoService } from '../../../services';
import { ComplianceProvider } from '../../../providers/compliance-api/compliance.provider';
import { TOKENS } from '../../../config/container';

@injectable()
export class CreateAccountUseCase
  implements UseCase<CreateAccountRequest, AccountResponse>
{
  constructor(
    @inject(TOKENS.AccountRepository)
    private readonly accountRepository: Repository<Account>,
    @inject(TOKENS.ComplianceProvider)
    private readonly complianceProvider: ComplianceProvider,
  ) {}

  async execute(input: CreateAccountRequest): Promise<AccountResponse> {
    const cleanDocument = input.document.replace(/\D/g, '');

    const existingAccount = await this.accountRepository.existsBy({
      document: cleanDocument,
      isDeleted: false,
    });

    if (existingAccount) {
      throw new AppError('Account already exists', 400, {
        document: cleanDocument,
      });
    }

    await this.complianceProvider.validateDocument({
      request: { document: cleanDocument },
      documentType: cleanDocument.length === 11 ? 'cpf' : 'cnpj',
    });

    const hashedPassword = await CryptoService.hashPassword(input.password);

    const createdAccount = await this.accountRepository.save({
      name: input.name.trim(),
      document: cleanDocument,
      password: hashedPassword,
      isDeleted: false,
    });

    return new AccountResponse(createdAccount);
  }
}
