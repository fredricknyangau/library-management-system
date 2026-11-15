import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { CreateGenreDto } from './dto/create-genre.dto.js';
import { UpdateGenreDto } from './dto/update-genre.dto.js';

// Prisma error codes: P2002 unique violation, P2025 record not found, P2003 FK violation
const code = (e: unknown): string | undefined => (e as { code?: string })?.code;

@Injectable()
export class GenresService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreateGenreDto) {
    try {
      return await this.prisma.genre.create({ data: dto });
    } catch (e) {
      if (code(e) === 'P2002') throw new ConflictException('Genre already exists');
      throw e;
    }
  }

  findAll() {
    return this.prisma.genre.findMany({ orderBy: { name: 'asc' } });
  }

  async findOne(id: number) {
    const genre = await this.prisma.genre.findUnique({ where: { id } });
    if (!genre) throw new NotFoundException(`Genre ${id} not found`);
    return genre;
  }

  async update(id: number, dto: UpdateGenreDto) {
    try {
      return await this.prisma.genre.update({ where: { id }, data: dto });
    } catch (e) {
      if (code(e) === 'P2025') throw new NotFoundException(`Genre ${id} not found`);
      if (code(e) === 'P2002') throw new ConflictException('Genre already exists');
      throw e;
    }
  }

  async remove(id: number) {
    try {
      return await this.prisma.genre.delete({ where: { id } });
    } catch (e) {
      if (code(e) === 'P2025') throw new NotFoundException(`Genre ${id} not found`);
      // Book.genreId is onDelete: Restrict
      if (code(e) === 'P2003') throw new ConflictException('Genre still has books');
      throw e;
    }
  }
}
