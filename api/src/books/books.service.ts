import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { CreateBookDto } from './dto/create-book.dto.js';
import { QueryBooksDto } from './dto/query-books.dto.js';
import { UpdateBookDto } from './dto/update-book.dto.js';

const code = (e: unknown): string | undefined => (e as { code?: string })?.code;

@Injectable()
export class BooksService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreateBookDto) {
    try {
      return await this.prisma.book.create({ data: dto, include: { genre: true } });
    } catch (e) {
      this.mapError(e);
    }
  }

  async findAll({ genreId, search, page, limit }: QueryBooksDto) {
    const where = {
      ...(genreId !== undefined && { genreId }),
      ...(search && {
        OR: [
          { title: { contains: search, mode: 'insensitive' as const } },
          { author: { contains: search, mode: 'insensitive' as const } },
        ],
      }),
    };

    const [data, total] = await this.prisma.$transaction([
      this.prisma.book.findMany({
        where,
        include: { genre: true },
        orderBy: [{ title: 'asc' }, { id: 'asc' }], // id tiebreaker => stable pages
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.book.count({ where }),
    ]);

    return { data, meta: { total, page, limit, totalPages: Math.ceil(total / limit) } };
  }

  async findOne(id: number) {
    const book = await this.prisma.book.findUnique({ where: { id }, include: { genre: true } });
    if (!book) throw new NotFoundException(`Book ${id} not found`);
    return book;
  }

  async update(id: number, dto: UpdateBookDto) {
    try {
      return await this.prisma.book.update({ where: { id }, data: dto, include: { genre: true } });
    } catch (e) {
      this.mapError(e, id);
    }
  }

  async remove(id: number) {
    try {
      return await this.prisma.book.delete({ where: { id } });
    } catch (e) {
      this.mapError(e, id);
    }
  }

  private mapError(e: unknown, id?: number): never {
    switch (code(e)) {
      case 'P2002':
        throw new ConflictException('A book with this ISBN or title/author already exists');
      case 'P2003':
        throw new NotFoundException('genreId does not exist');
      case 'P2025':
        throw new NotFoundException(`Book ${id} not found`);
      default:
        throw e;
    }
  }
}
