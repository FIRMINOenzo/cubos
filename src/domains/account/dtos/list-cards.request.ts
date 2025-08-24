import { Transform } from 'class-transformer';
import { IsOptional, IsNumber, Min } from 'class-validator';

export class ListCardsRequest {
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
}
