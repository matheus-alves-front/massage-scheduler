import { Injectable } from '@nestjs/common';
import { Prisma, type BookingStatus } from '@prisma/client';
import { PrismaService } from '../../../common/prisma/prisma.service';

type Db = PrismaService | Prisma.TransactionClient;

@Injectable()
export class BookingRepository {
  constructor(private readonly prisma: PrismaService) {}

  findProfessionalBySlug(db: Db, slug: string) {
    return db.professional.findUnique({ where: { slug } });
  }

  findProfessionalById(db: Db, id: string) {
    return db.professional.findUnique({ where: { id } });
  }

  findProfessionalService(db: Db, input: { id?: string; professionalId: string; serviceId?: string }) {
    if (input.id) {
      return db.professionalService.findUnique({
        where: { id: input.id },
        include: { service: true, professional: true },
      });
    }

    if (input.serviceId) {
      return db.professionalService.findFirst({
        where: { professionalId: input.professionalId, serviceId: input.serviceId, isActive: true },
        include: { service: true, professional: true },
      });
    }

    return null;
  }

  listAvailabilityRules(db: Db, professionalId: string, weekday: number) {
    return db.availabilityRule.findMany({
      where: { professionalId, weekday, isActive: true },
      orderBy: [{ startTime: 'asc' }],
    });
  }

  listAvailabilityExceptionsByDay(db: Db, professionalId: string, dayStartUtc: Date, dayEndUtc: Date) {
    return db.availabilityException.findMany({
      where: { professionalId, date: { gte: dayStartUtc, lt: dayEndUtc } },
      orderBy: [{ date: 'asc' }, { startTime: 'asc' }],
    });
  }

  listManualBlocks(db: Db, professionalId: string, rangeStart: Date, rangeEnd: Date) {
    return db.manualBlock.findMany({
      where: { professionalId, startAt: { lt: rangeEnd }, endAt: { gt: rangeStart } },
      orderBy: [{ startAt: 'asc' }],
    });
  }

  listBookingsBlocking(db: Db, input: {
    professionalId: string;
    rangeStart: Date;
    rangeEnd: Date;
    statuses: BookingStatus[];
  }) {
    return db.booking.findMany({
      where: {
        professionalId: input.professionalId,
        status: { in: input.statuses },
        startAt: { lt: input.rangeEnd },
        endAt: { gt: input.rangeStart },
      },
      orderBy: [{ startAt: 'asc' }],
    });
  }

  findConflicts(db: Db, input: {
    professionalId: string;
    startAt: Date;
    endAt: Date;
    bufferMinutes: number;
  }) {
    const startMinus = new Date(input.startAt.getTime() - input.bufferMinutes * 60_000);
    const endPlus = new Date(input.endAt.getTime() + input.bufferMinutes * 60_000);
    return db.booking.findMany({
      where: {
        professionalId: input.professionalId,
        status: { in: ['PENDING', 'CONFIRMED'] },
        startAt: { lt: endPlus },
        endAt: { gt: startMinus },
      },
      select: { id: true, startAt: true, endAt: true, status: true },
      take: 5,
    });
  }
}

