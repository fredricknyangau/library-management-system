import { Type } from 'class-transformer';
import { IsInt, IsNotEmpty, IsOptional, IsString, Matches, Max, MaxLength, Min } from 'class-validator';

export class CreateBookDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  title: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  author: string;

  // ISBN-10 or ISBN-13, hyphens/spaces allowed (format check only, no checksum)
  @IsString()
  @Matches(/^(?:\d[- ]?){9}[\dXx]$|^(?:\d[- ]?){12}\d$/, { message: 'isbn must be a valid ISBN-10 or ISBN-13' })
  isbn: string;

  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(100000)
  totalCopies: number;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  genreId: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(3000)
  publishedYear?: number;
}
