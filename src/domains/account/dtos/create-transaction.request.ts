import { IsNumber, IsString, IsNotEmpty } from 'class-validator';
import { IsNonZero } from './validators/is-non-zero.validator';

export class CreateTransactionRequest {
  @IsNumber()
  @IsNonZero({ message: 'Value cannot be zero' })
  value: number;

  @IsString()
  @IsNotEmpty({ message: 'Description is required' })
  description: string;
}
