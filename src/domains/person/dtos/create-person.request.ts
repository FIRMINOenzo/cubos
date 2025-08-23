import { IsString, IsNotEmpty } from 'class-validator';

export class CreatePersonRequest {
  @IsString()
  @IsNotEmpty({ message: 'Name is required' })
  name: string;

  @IsString()
  @IsNotEmpty({ message: 'Document is required' })
  document: string;

  @IsString()
  @IsNotEmpty({ message: 'Password is required' })
  password: string;
}
