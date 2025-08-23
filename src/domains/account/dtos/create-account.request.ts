import { IsString, IsNotEmpty, Matches } from 'class-validator';

export class CreateAccountRequest {
  @IsString()
  @IsNotEmpty({ message: 'Branch is required' })
  @Matches(/^\d{3}$/, { message: 'Branch must have exactly 3 digits' })
  branch: string;

  @IsString()
  @IsNotEmpty({ message: 'Account is required' })
  @Matches(/^\d{7}-\d$/, { message: 'Account must match format XXXXXXX-X' })
  account: string;
}
