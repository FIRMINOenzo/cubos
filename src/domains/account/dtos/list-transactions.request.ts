import { Transform } from 'class-transformer';
import { IsOptional, IsNumber, Min, IsEnum } from 'class-validator';
import { TransactionType } from '../../../database/entities/Transaction';

export class ListTransactionsRequest {
  @IsOptional()
  @IsNumber()
  @Min(1)
  @Transform(({ value }) => (value ? parseInt(value, 10) : 10))
  itemsPerPage: number = 10;

  @IsOptional()
  @IsNumber()
  @Min(1)
  @Transform(({ value }) => (value ? parseInt(value, 10) : 1))
  currentPage: number = 1;

  @IsOptional()
  @IsEnum(TransactionType)
  type?: TransactionType;
}
