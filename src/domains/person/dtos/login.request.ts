import { IsNotEmpty, IsString, MinLength } from 'class-validator';

export class LoginRequest {
  @IsString()
  @IsNotEmpty()
  document: string;

  @IsString()
  @IsNotEmpty()
  @MinLength(1)
  password: string;
}
