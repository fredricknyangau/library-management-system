import { IsInt, IsISO8601, Min } from 'class-validator';

export class CreateBookingDto {
  @IsInt()
  @Min(1)
  spaceId: number;

  @IsISO8601()
  startTime: string;

  @IsISO8601()
  endTime: string;
}
