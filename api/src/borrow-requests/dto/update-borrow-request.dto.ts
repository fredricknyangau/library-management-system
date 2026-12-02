import { IsEnum, IsInt, IsISO8601, IsOptional, Min } from 'class-validator';
import { BorrowStatus } from '../../generated/prisma/client.js';

export class UpdateBorrowRequestDto {
  @IsEnum(BorrowStatus)
  status: BorrowStatus;

  @IsOptional()
  @IsISO8601()
  dueDate?: string;

  @IsOptional()
  @IsISO8601()
  returnedAt?: string;

  @IsOptional()
  @IsInt()
  @Min(0)
  ratePerDay?: number;
}
