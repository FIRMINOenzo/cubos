import { IsNumber, IsString, IsNotEmpty, IsUUID } from 'class-validator';
import { IsNonZero } from '../../../utils/validators/is-non-zero.validator';

export class CreateInternalTransferRequest {
  @IsString()
  @IsNotEmpty({ message: 'Receiver account ID is required' })
  @IsUUID(4, { message: 'Receiver account ID must be a valid UUID' })
  receiverAccountId: string;

  @IsNumber()
  @IsNonZero({ message: 'Value cannot be zero' })
  value: number;

  @IsString()
  @IsNotEmpty({ message: 'Description is required' })
  description: string;
}
