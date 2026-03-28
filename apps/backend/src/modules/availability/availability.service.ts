import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { DateTime } from 'luxon';
import type { Env } from '../../common/configs/env.schema';
import { PrismaService } from '../../common/prisma/prisma.service';
import { timeHHmmToMinutes } from '../../common/utils/time';
import { AvailabilityRepository } from './repository/availability.repository';

@Injectable()
export class AvailabilityService {
  constructor(
    private readonly repo: AvailabilityRepository,
    private readonly prisma: PrismaService,
    private readonly config: ConfigService<Env, true>,
  ) {}

  private async getProfessionalIdForUser(userId: string): Promise<string> {
    const professional = await this.prisma.professional.findFirst({ where: { userId } });
    if (!professional) throw new BadRequestException('User is not linked to a professional');
    return professional.id;
  }

  async getMyAvailability(userId: string) {
    const professionalId = await this.getProfessionalIdForUser(userId);
    const data = await this.repo.getAllForProfessional(professionalId);
    if (!data) return { rules: [], exceptions: [], blocks: [] };
    return { rules: data.rules, exceptions: data.exceptions, blocks: data.manualBlocks };
  }

  private ensureTimeRangeValid(startTime: string, endTime: string) {
    const start = timeHHmmToMinutes(startTime);
    const end = timeHHmmToMinutes(endTime);
    if (start >= end) throw new BadRequestException('Invalid time range');
  }

  private overlaps(a: { start: number; end: number }, b: { start: number; end: number }) {
    return a.start < b.end && a.end > b.start;
  }

  async createRule(userId: string, input: { weekday: number; startTime: string; endTime: string; isActive?: boolean }) {
    const professionalId = await this.getProfessionalIdForUser(userId);
    this.ensureTimeRangeValid(input.startTime, input.endTime);

    const rules = await this.repo.listRules(professionalId);
    const newRange = { start: timeHHmmToMinutes(input.startTime), end: timeHHmmToMinutes(input.endTime) };
    const conflict = rules.some((r) => {
      if (r.weekday !== input.weekday) return false;
      return this.overlaps(
        { start: timeHHmmToMinutes(r.startTime), end: timeHHmmToMinutes(r.endTime) },
        newRange,
      );
    });
    if (conflict) throw new BadRequestException('Rule overlaps an existing rule');

    return this.repo.createRule({
      professionalId,
      weekday: input.weekday,
      startTime: input.startTime,
      endTime: input.endTime,
      isActive: input.isActive ?? true,
    });
  }

  async updateRule(
    userId: string,
    ruleId: string,
    input: Partial<{ weekday: number; startTime: string; endTime: string; isActive: boolean }>,
  ) {
    const professionalId = await this.getProfessionalIdForUser(userId);
    const existing = await this.repo.findRuleById(ruleId);
    if (!existing || existing.professionalId !== professionalId) throw new NotFoundException('Rule not found');

    const weekday = input.weekday ?? existing.weekday;
    const startTime = input.startTime ?? existing.startTime;
    const endTime = input.endTime ?? existing.endTime;
    this.ensureTimeRangeValid(startTime, endTime);

    const rules = await this.repo.listRules(professionalId);
    const newRange = { start: timeHHmmToMinutes(startTime), end: timeHHmmToMinutes(endTime) };
    const conflict = rules.some((r) => {
      if (r.id === ruleId) return false;
      if (r.weekday !== weekday) return false;
      return this.overlaps(
        { start: timeHHmmToMinutes(r.startTime), end: timeHHmmToMinutes(r.endTime) },
        newRange,
      );
    });
    if (conflict) throw new BadRequestException('Rule overlaps an existing rule');

    return this.repo.updateRule(ruleId, { ...input, weekday, startTime, endTime });
  }

  async createException(
    userId: string,
    input: { date: string; startTime?: string; endTime?: string; type: 'FULL_DAY_OFF' | 'PARTIAL_BLOCK' },
  ) {
    const professionalId = await this.getProfessionalIdForUser(userId);
    const tz = this.config.get('DEFAULT_TIMEZONE');
    const day = DateTime.fromISO(input.date, { zone: tz });
    if (!day.isValid) throw new BadRequestException('Invalid date');

    if (input.type === 'PARTIAL_BLOCK') {
      if (!input.startTime || !input.endTime) throw new BadRequestException('startTime/endTime required');
      this.ensureTimeRangeValid(input.startTime, input.endTime);
    }

    const dateAtMidnight = day.startOf('day').toUTC().toJSDate();
    return this.repo.createException({
      professionalId,
      date: dateAtMidnight,
      startTime: input.startTime,
      endTime: input.endTime,
      type: input.type,
    });
  }

  async createManualBlock(userId: string, input: { startAt: string; endAt: string; reason?: string }) {
    const professionalId = await this.getProfessionalIdForUser(userId);
    const startAt = new Date(input.startAt);
    const endAt = new Date(input.endAt);
    if (Number.isNaN(startAt.getTime()) || Number.isNaN(endAt.getTime())) {
      throw new BadRequestException('Invalid date');
    }
    if (startAt >= endAt) throw new BadRequestException('Invalid time range');

    const conflicts = await this.repo.listManualBlocksByRange(professionalId, startAt, endAt);
    if (conflicts.length) throw new BadRequestException('Block overlaps an existing block');

    return this.repo.createManualBlock({ professionalId, startAt, endAt, reason: input.reason });
  }

  async deleteManualBlock(userId: string, blockId: string) {
    const professionalId = await this.getProfessionalIdForUser(userId);
    const existing = await this.repo.findManualBlockById(blockId);
    if (!existing || existing.professionalId !== professionalId) throw new NotFoundException('Block not found');
    return this.repo.deleteManualBlock(blockId);
  }

  async deleteRule(userId: string, ruleId: string) {
    const professionalId = await this.getProfessionalIdForUser(userId);
    const existing = await this.repo.findRuleById(ruleId);
    if (!existing || existing.professionalId !== professionalId) throw new NotFoundException('Rule not found');
    return this.repo.deleteRule(ruleId);
  }

  async deleteException(userId: string, exceptionId: string) {
    const professionalId = await this.getProfessionalIdForUser(userId);
    const existing = await this.repo.findExceptionById(exceptionId);
    if (!existing || existing.professionalId !== professionalId) throw new NotFoundException('Exception not found');
    return this.repo.deleteException(exceptionId);
  }
}
