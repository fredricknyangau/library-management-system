import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { BorrowStatus } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { CreateBorrowRequestDto } from './dto/create-borrow-request.dto.js';
import { UpdateBorrowRequestDto } from './dto/update-borrow-request.dto.js';
import { calculateFine } from './fine-calculator.js';

const DEFAULT_LOAN_DAYS = 14;
const MS_PER_DAY = 86_400_000;

const INCLUDE_RELATIONS = {
  book: { select: { id: true, title: true, author: true, isbn: true } },
  user: { select: { id: true, name: true, email: true, role: true } },
};

@Injectable()
export class BorrowRequestsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(userId: number, dto: CreateBorrowRequestDto) {
    const rawIds = dto.bookIds?.length ? dto.bookIds : dto.bookId ? [dto.bookId] : [];
    const bookIds = [...new Set(rawIds)];

    if (bookIds.length === 0) {
      throw new BadRequestException('Provide at least one bookId or bookIds');
    }

    const existingBooks = await this.prisma.book.findMany({
      where: { id: { in: bookIds } },
      select: { id: true },
    });

    if (existingBooks.length !== bookIds.length) {
      const found = new Set(existingBooks.map((b) => b.id));
      const missing = bookIds.filter((id) => !found.has(id));
      throw new NotFoundException(`Book(s) not found: ${missing.join(', ')}`);
    }

    const created = await this.prisma.$transaction(
      bookIds.map((bookId) =>
        this.prisma.borrowRequest.create({
          data: { userId, bookId, status: BorrowStatus.PENDING },
          include: INCLUDE_RELATIONS,
        }),
      ),
    );

    return dto.bookIds ? created : created[0];
  }

  findMine(userId: number) {
    return this.prisma.borrowRequest.findMany({
      where: { userId },
      include: { book: INCLUDE_RELATIONS.book },
      orderBy: { requestedAt: 'desc' },
    });
  }

  findAll(status?: BorrowStatus) {
    return this.prisma.borrowRequest.findMany({
      where: status ? { status } : undefined,
      include: INCLUDE_RELATIONS,
      orderBy: { requestedAt: 'desc' },
    });
  }

  async updateStatus(id: number, dto: UpdateBorrowRequestDto) {
    const existing = await this.prisma.borrowRequest.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException(`Borrow request #${id} not found`);
    }

    const data: {
      status: BorrowStatus;
      dueDate?: Date;
      returnedAt?: Date;
      fineAmount?: number;
    } = { status: dto.status };

    if (dto.status === BorrowStatus.APPROVED) {
      data.dueDate = dto.dueDate
        ? new Date(dto.dueDate)
        : existing.dueDate ?? new Date(Date.now() + DEFAULT_LOAN_DAYS * MS_PER_DAY);
    }

    if (dto.status === BorrowStatus.RETURNED) {
      const returnedAt = dto.returnedAt ? new Date(dto.returnedAt) : new Date();
      const dueDate = dto.dueDate ? new Date(dto.dueDate) : existing.dueDate;
      data.returnedAt = returnedAt;
      data.fineAmount = dueDate ? calculateFine(dueDate, returnedAt, dto.ratePerDay) : 0;
    }

    return this.prisma.borrowRequest.update({
      where: { id },
      data,
      include: INCLUDE_RELATIONS,
    });
  }
}
