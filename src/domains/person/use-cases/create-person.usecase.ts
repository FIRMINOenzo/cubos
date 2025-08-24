import { injectable, inject } from 'tsyringe';
import { UseCase } from '../../../utils/use-cases';
import { PersonResponse, CreatePersonRequest } from '../dtos';
import { Repository } from 'typeorm';
import { Person } from '../../../database/entities';
import { AppError } from '../../../utils/errors';
import { CryptoService } from '../../../services';
import { ComplianceProvider } from '../../../providers/compliance-api/compliance.provider';
import { TOKENS } from '../../../config/container';
import { DOCUMENT_LENGTH } from '../../../utils/constants/document.constants';

@injectable()
export class CreatePersonUseCase
  implements UseCase<CreatePersonRequest, PersonResponse>
{
  constructor(
    @inject(TOKENS.PersonRepository)
    private readonly personRepository: Repository<Person>,
    @inject(TOKENS.ComplianceProvider)
    private readonly complianceProvider: ComplianceProvider,
  ) {}

  async execute(input: CreatePersonRequest): Promise<PersonResponse> {
    const cleanDocument = input.document.replace(/\D/g, '');

    const existingPerson = await this.personRepository.existsBy({
      document: cleanDocument,
      isDeleted: false,
    });

    if (existingPerson) {
      throw new AppError('Person already exists', 400, {
        document: cleanDocument,
      });
    }

    await this.complianceProvider.validateDocument({
      request: { document: cleanDocument },
      documentType: cleanDocument.length === DOCUMENT_LENGTH.CPF ? 'cpf' : 'cnpj',
    });

    const hashedPassword = await CryptoService.hashPassword(input.password);

    const createdPerson = await this.personRepository.save({
      name: input.name.trim(),
      document: cleanDocument,
      password: hashedPassword,
      isDeleted: false,
    });

    return new PersonResponse(createdPerson);
  }
}
