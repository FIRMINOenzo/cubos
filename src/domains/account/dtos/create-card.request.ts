import { IsString, IsIn, Matches, MinLength, MaxLength } from 'class-validator';

export class CreateCardRequest {
  @IsString()
  @IsIn(['physical', 'virtual'])
  type: string;

  @IsString()
  @MinLength(16, {
    message: 'Number must contain at least 16 digits without spaces',
  })
  @MaxLength(19, {
    message: 'Number must contain at most 19 digits with spaces',
  })
  number: string;

  @IsString()
  @Matches(/^\d{3}$/, { message: 'CVV must contain exactly 3 digits' })
  cvv: string;
}
