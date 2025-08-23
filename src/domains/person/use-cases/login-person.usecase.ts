import { injectable, inject } from 'tsyringe';
import { UseCase } from '../../../utils/use-cases';
import { LoginRequest, TokenResponse } from '../dtos';
import { Repository } from 'typeorm';
import { Person } from '../../../database/entities';
import { AppError } from '../../../utils/errors';
import { CryptoService, JwtService } from '../../../services';
import { TOKENS } from '../../../config/container';

@injectable()
export class LoginPersonUseCase
  implements UseCase<LoginRequest, TokenResponse>
{
  constructor(
    @inject(TOKENS.PersonRepository)
    private readonly personRepository: Repository<Person>,
  ) {}

  async execute(input: LoginRequest): Promise<TokenResponse> {
    const cleanDocument = input.document.replace(/\D/g, '');

    const person = await this.personRepository.findOne({
      where: {
        document: cleanDocument,
        isDeleted: false,
      },
    });

    if (!person) {
      throw new AppError('Person not found with informed document', 404, {
        document: cleanDocument,
      });
    }

    const isValidPassword = await CryptoService.comparePassword(
      input.password,
      person.password,
    );

    if (!isValidPassword) {
      throw new AppError('Invalid password', 401, {
        document: cleanDocument,
      });
    }

    const token = JwtService.generateToken({
      personId: person.id,
      document: person.document,
    });

    return new TokenResponse(token);
  }
}
