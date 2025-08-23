import { IsNotEmpty, IsString, MinLength } from 'class-validator';

export class LoginAccountRequest {
  @IsString()
  @IsNotEmpty()
  document: string;

  @IsString()
  @IsNotEmpty()
  @MinLength(1)
  password: string;
}
