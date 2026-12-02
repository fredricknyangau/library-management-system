import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { BookingStatus } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { CreateBookingDto } from './dto/create-booking.dto.js';

const INCLUDE_RELATIONS = {
  space: true,
  user: { select: { id: true, name: true, email: true, role: true } },
};

@Injectable()
export class BookingsService {
  constructor(private readonly prisma: PrismaService) {}

  listSpaces() {
    return this.prisma.space.findMany({ orderBy: { name: 'asc' } });
  }

  async create(userId: number, dto: CreateBookingDto) {
    const startTime = new Date(dto.startTime);
    const endTime = new Date(dto.endTime);

    if (Number.isNaN(startTime.getTime()) || Number.isNaN(endTime.getTime())) {
      throw new BadRequestException('Invalid startTime or endTime');
    }
    if (endTime <= startTime) {
      throw new BadRequestException('endTime must be after startTime');
    }

    const space = await this.prisma.space.findUnique({ where: { id: dto.spaceId } });
    if (!space) {
      throw new NotFoundException(`Space #${dto.spaceId} not found`);
    }

    const conflict = await this.prisma.booking.findFirst({
      where: {
        spaceId: dto.spaceId,
        status: BookingStatus.CONFIRMED,
        startTime: { lt: endTime },
        endTime: { gt: startTime },
      },
    });

    if (conflict) {
      throw new ConflictException('Space is already booked during the requested time slot');
    }

    return this.prisma.booking.create({
      data: {
        userId,
        spaceId: dto.spaceId,
        startTime,
        endTime,
        status: BookingStatus.CONFIRMED,
      },
      include: INCLUDE_RELATIONS,
    });
  }

  findMine(userId: number) {
    return this.prisma.booking.findMany({
      where: { userId },
      include: { space: true },
      orderBy: { startTime: 'desc' },
    });
  }

  findAll() {
    return this.prisma.booking.findMany({
      include: INCLUDE_RELATIONS,
      orderBy: { startTime: 'desc' },
    });
  }

  async cancel(id: number, user: { id: number; role: string }) {
    const where = user.role === 'LIBRARIAN' ? { id } : { id, userId: user.id };
    const existing = await this.prisma.booking.findFirst({ where });
    if (!existing) {
      throw new NotFoundException(`Booking #${id} not found`);
    }

    return this.prisma.booking.update({
      where: { id },
      data: { status: BookingStatus.CANCELLED },
      include: INCLUDE_RELATIONS,
    });
  }
}
