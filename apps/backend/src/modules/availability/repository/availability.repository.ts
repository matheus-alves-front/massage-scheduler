import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../common/prisma/prisma.service';

@Injectable()
export class AvailabilityRepository {
  constructor(private readonly prisma: PrismaService) {}

  getAllForProfessional(professionalId: string) {
    return this.prisma.professional.findUnique({
      where: { id: professionalId },
      select: {
        rules: { orderBy: [{ weekday: 'asc' }, { startTime: 'asc' }] },
        exceptions: { orderBy: [{ date: 'asc' }, { startTime: 'asc' }] },
        manualBlocks: { orderBy: [{ startAt: 'asc' }] },
      },
    });
  }

  listRules(professionalId: string) {
    return this.prisma.availabilityRule.findMany({
      where: { professionalId },
      orderBy: [{ weekday: 'asc' }, { startTime: 'asc' }],
    });
  }

  createRule(data: {
    professionalId: string;
    weekday: number;
    startTime: string;
    endTime: string;
    isActive?: boolean;
  }) {
    return this.prisma.availabilityRule.create({ data });
  }

  findRuleById(id: string) {
    return this.prisma.availabilityRule.findUnique({ where: { id } });
  }

  updateRule(
    id: string,
    data: Partial<{ weekday: number; startTime: string; endTime: string; isActive: boolean }>,
  ) {
    return this.prisma.availabilityRule.update({ where: { id }, data });
  }

  deleteRule(id: string) {
    return this.prisma.availabilityRule.delete({ where: { id } });
  }

  createException(data: {
    professionalId: string;
    date: Date;
    startTime?: string;
    endTime?: string;
    type: 'FULL_DAY_OFF' | 'PARTIAL_BLOCK';
  }) {
    return this.prisma.availabilityException.create({
      data: {
        professionalId: data.professionalId,
        date: data.date,
        startTime: data.startTime,
        endTime: data.endTime,
        type: data.type,
      },
    });
  }

  findExceptionById(id: string) {
    return this.prisma.availabilityException.findUnique({ where: { id } });
  }

  deleteException(id: string) {
    return this.prisma.availabilityException.delete({ where: { id } });
  }

  listExceptionsByDateRange(professionalId: string, start: Date, end: Date) {
    return this.prisma.availabilityException.findMany({
      where: { professionalId, date: { gte: start, lt: end } },
      orderBy: [{ date: 'asc' }, { startTime: 'asc' }],
    });
  }

  createManualBlock(data: {
    professionalId: string;
    startAt: Date;
    endAt: Date;
    reason?: string;
  }) {
    return this.prisma.manualBlock.create({ data });
  }

  findManualBlockById(id: string) {
    return this.prisma.manualBlock.findUnique({ where: { id } });
  }

  deleteManualBlock(id: string) {
    return this.prisma.manualBlock.delete({ where: { id } });
  }

  listManualBlocksByRange(professionalId: string, start: Date, end: Date) {
    return this.prisma.manualBlock.findMany({
      where: { professionalId, startAt: { lt: end }, endAt: { gt: start } },
      orderBy: [{ startAt: 'asc' }],
    });
  }
}
