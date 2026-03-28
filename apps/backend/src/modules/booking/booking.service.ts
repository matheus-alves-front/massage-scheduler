import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Prisma, type BookingStatus } from '@prisma/client';
import { DateTime } from 'luxon';
import type { Env } from '../../common/configs/env.schema';
import { PrismaService } from '../../common/prisma/prisma.service';
import { normalizePhone } from '../../common/utils/phone';
import { timeHHmmToMinutes } from '../../common/utils/time';
import { AppLogger } from '../../common/observability/app-logger.service';
import { AuditService } from '../audit/audit.service';
import { NotificationsService } from '../notifications/notifications.service';
import { BookingRepository } from './repository/booking.repository';

type Interval = { start: DateTime; end: DateTime };

@Injectable()
export class BookingService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly repo: BookingRepository,
    private readonly config: ConfigService<Env, true>,
    private readonly notifications: NotificationsService,
    private readonly audit: AuditService,
    private readonly logger: AppLogger,
  ) {}

  private weekday0To6(dt: DateTime): number {
    return dt.weekday % 7;
  }

  private subtractIntervals(base: Interval[], blocks: Interval[]): Interval[] {
    let result = base;
    for (const block of blocks) {
      const next: Interval[] = [];
      for (const interval of result) {
        if (block.end <= interval.start || block.start >= interval.end) {
          next.push(interval);
          continue;
        }
        if (block.start > interval.start) next.push({ start: interval.start, end: block.start });
        if (block.end < interval.end) next.push({ start: block.end, end: interval.end });
      }
      result = next;
    }
    return result;
  }

  private toDateTimeInDay(day: DateTime, hhmm: string): DateTime {
    const minutes = timeHHmmToMinutes(hhmm);
    return day.startOf('day').plus({ minutes });
  }

  async getSlots(input: {
    professionalSlug: string;
    professionalServiceId?: string;
    serviceId?: string;
    date: string;
    tz?: string;
  }) {
    const tz = input.tz ?? this.config.get('DEFAULT_TIMEZONE');
    const day = DateTime.fromISO(input.date, { zone: tz });
    if (!day.isValid) throw new BadRequestException('Invalid date');

    const professional = await this.repo.findProfessionalBySlug(this.prisma, input.professionalSlug);
    if (!professional || !professional.isActive) {
      return { slots: [], timezone: tz };
    }

    const professionalService = await this.repo.findProfessionalService(this.prisma, {
      id: input.professionalServiceId,
      professionalId: professional.id,
      serviceId: input.serviceId,
    });
    if (!professionalService || !professionalService.isActive || !professionalService.service.isActive) {
      return { slots: [], timezone: tz };
    }

    const durationMinutes = toPositiveInt(
      professionalService.durationMinutes ??
        professionalService.service.baseDurationMinutes ??
        this.config.get('SERVICE_DEFAULT_DURATION_MINUTES'),
    );
    const slotInterval = this.config.get('BOOKING_SLOT_INTERVAL_MINUTES');
    const bufferMinutes = this.config.get('BOOKING_BUFFER_MINUTES');

    const weekday = this.weekday0To6(day);

    const dayStart = day.startOf('day');
    const dayEnd = dayStart.plus({ days: 1 });

    const [rules, exceptions, manualBlocks] = await Promise.all([
      this.repo.listAvailabilityRules(this.prisma, professional.id, weekday),
      this.repo.listAvailabilityExceptionsByDay(
        this.prisma,
        professional.id,
        dayStart.toUTC().toJSDate(),
        dayEnd.toUTC().toJSDate(),
      ),
      this.repo.listManualBlocks(this.prisma, professional.id, dayStart.toUTC().toJSDate(), dayEnd.toUTC().toJSDate()),
    ]);

    let windows: Interval[] = rules.map((r) => ({
      start: this.toDateTimeInDay(day, r.startTime),
      end: this.toDateTimeInDay(day, r.endTime),
    }));

    const fullDayOff = exceptions.some((e) => e.type === 'FULL_DAY_OFF');
    if (fullDayOff) return { slots: [], timezone: tz };

    const exceptionBlocks: Interval[] = exceptions
      .filter((e) => e.type === 'PARTIAL_BLOCK' && e.startTime && e.endTime)
      .map((e) => ({
        start: this.toDateTimeInDay(day, e.startTime as string),
        end: this.toDateTimeInDay(day, e.endTime as string),
      }));

    const manualBlocksIntervals: Interval[] = manualBlocks.map((b) => ({
      start: DateTime.fromJSDate(b.startAt, { zone: 'utc' }).setZone(tz),
      end: DateTime.fromJSDate(b.endAt, { zone: 'utc' }).setZone(tz),
    }));

    windows = this.subtractIntervals(windows, [...exceptionBlocks, ...manualBlocksIntervals]);

    const bookings = await this.repo.listBookingsBlocking(this.prisma, {
      professionalId: professional.id,
      rangeStart: dayStart.toUTC().toJSDate(),
      rangeEnd: dayEnd.toUTC().toJSDate(),
      statuses: ['PENDING', 'CONFIRMED'] as BookingStatus[],
    });

    const bookingBlocks: Interval[] = bookings.map((b) => ({
      start: DateTime.fromJSDate(b.startAt, { zone: 'utc' }).setZone(tz).minus({ minutes: bufferMinutes }),
      end: DateTime.fromJSDate(b.endAt, { zone: 'utc' }).setZone(tz).plus({ minutes: bufferMinutes }),
    }));

    windows = this.subtractIntervals(windows, bookingBlocks);

    const slots: string[] = [];
    for (const window of windows) {
      if (window.end <= window.start) continue;
      // Align start to slot interval boundary.
      const fromMidnight = Math.floor(window.start.diff(window.start.startOf('day'), 'minutes').minutes);
      const aligned = Math.ceil(fromMidnight / slotInterval) * slotInterval;
      let cursor = window.start.startOf('day').plus({ minutes: aligned });
      if (cursor < window.start) cursor = cursor.plus({ minutes: slotInterval });

      while (cursor.plus({ minutes: durationMinutes }) <= window.end) {
        slots.push(cursor.toUTC().toISO() as string);
        cursor = cursor.plus({ minutes: slotInterval });
      }
    }

    return { slots, timezone: tz };
  }

  private async isSlotWithinAvailability(
    tx: Prisma.TransactionClient,
    input: { professionalId: string; startAt: Date; endAt: Date },
  ) {
    const tz = this.config.get('DEFAULT_TIMEZONE');
    const start = DateTime.fromJSDate(input.startAt, { zone: 'utc' }).setZone(tz);
    const end = DateTime.fromJSDate(input.endAt, { zone: 'utc' }).setZone(tz);
    const dayStart = start.startOf('day');
    const dayEnd = dayStart.plus({ days: 1 });
    const weekday = this.weekday0To6(start);

    const [rules, exceptions, manualBlocks] = await Promise.all([
      this.repo.listAvailabilityRules(tx, input.professionalId, weekday),
      this.repo.listAvailabilityExceptionsByDay(
        tx,
        input.professionalId,
        dayStart.toUTC().toJSDate(),
        dayEnd.toUTC().toJSDate(),
      ),
      this.repo.listManualBlocks(tx, input.professionalId, dayStart.toUTC().toJSDate(), dayEnd.toUTC().toJSDate()),
    ]);

    if (!rules.length) return false;
    if (exceptions.some((e) => e.type === 'FULL_DAY_OFF')) return false;

    const windows: Interval[] = rules.map((r) => ({
      start: this.toDateTimeInDay(dayStart, r.startTime),
      end: this.toDateTimeInDay(dayStart, r.endTime),
    }));

    const manualOverlap = manualBlocks.some((b) => {
      const bStart = DateTime.fromJSDate(b.startAt, { zone: 'utc' }).setZone(tz);
      const bEnd = DateTime.fromJSDate(b.endAt, { zone: 'utc' }).setZone(tz);
      return bStart < end && bEnd > start;
    });
    if (manualOverlap) return false;

    const partialBlocks = exceptions
      .filter((e) => e.type === 'PARTIAL_BLOCK' && e.startTime && e.endTime)
      .map((e) => ({
        start: this.toDateTimeInDay(dayStart, e.startTime as string),
        end: this.toDateTimeInDay(dayStart, e.endTime as string),
      }));

    const blocked = partialBlocks.some((b) => b.start < end && b.end > start);
    if (blocked) return false;

    // Must fit in at least one window.
    return windows.some((w) => start >= w.start && end <= w.end);
  }

  async createPublicBooking(input: {
    professionalSlug?: string;
    professionalId?: string;
    professionalServiceId?: string;
    serviceId?: string;
    startAt: string;
    clientName: string;
    clientPhone: string;
    clientEmail?: string;
    notes?: string;
  }) {
    const startAt = new Date(input.startAt);
    if (Number.isNaN(startAt.getTime())) throw new BadRequestException('Invalid startAt');

    const clientPhone = normalizePhone(input.clientPhone);

    return this.prisma.$transaction(async (tx) => {
      const professional =
        input.professionalId
          ? await this.repo.findProfessionalById(tx, input.professionalId)
          : input.professionalSlug
            ? await this.repo.findProfessionalBySlug(tx, input.professionalSlug)
            : null;

      if (!professional) throw new NotFoundException('Professional not found');
      if (!professional.isActive) throw new BadRequestException('Professional is inactive');

      const professionalService = await this.repo.findProfessionalService(tx, {
        id: input.professionalServiceId,
        professionalId: professional.id,
        serviceId: input.serviceId,
      });
      if (!professionalService || !professionalService.isActive || !professionalService.service.isActive) {
        throw new BadRequestException('Service not available');
      }

      const durationMinutes = toPositiveInt(
        professionalService.durationMinutes ??
          professionalService.service.baseDurationMinutes ??
          this.config.get('SERVICE_DEFAULT_DURATION_MINUTES'),
      );
      const endAt = new Date(startAt.getTime() + durationMinutes * 60_000);

      const bufferMinutes = this.config.get('BOOKING_BUFFER_MINUTES');
      const conflicts = await this.repo.findConflicts(tx, {
        professionalId: professional.id,
        startAt,
        endAt,
        bufferMinutes,
      });
      if (conflicts.length) throw new BadRequestException('Selected time is not available');

      const okAvailability = await this.isSlotWithinAvailability(tx, {
        professionalId: professional.id,
        startAt,
        endAt,
      });
      if (!okAvailability) throw new BadRequestException('Selected time is not available');

      return tx.booking.create({
        data: {
          professionalId: professional.id,
          serviceId: professionalService.serviceId,
          startAt,
          endAt,
          status: 'PENDING',
          priceCents: professionalService.priceCents,
          currency: 'BRL',
          clientName: input.clientName,
          clientPhone,
          clientEmail: input.clientEmail,
          notes: input.notes,
        },
      });
    });
  }

  async listClientBookings(client: { email?: string; phone?: string }) {
    const phone = client.phone ? normalizePhone(client.phone) : undefined;
    const or = [
      client.email ? { clientEmail: client.email } : null,
      phone ? { clientPhone: phone } : null,
    ].filter(Boolean) as Array<{ clientEmail?: string; clientPhone?: string }>;
    if (!or.length) {
      throw new BadRequestException('Invalid client identity');
    }

    const now = new Date();
    const [upcoming, history] = await Promise.all([
      this.prisma.booking.findMany({
        where: { OR: or, startAt: { gte: now } },
        orderBy: { startAt: 'asc' },
        include: { professional: true, service: true, payments: true },
      }),
      this.prisma.booking.findMany({
        where: { OR: or, startAt: { lt: now } },
        orderBy: { startAt: 'desc' },
        include: { professional: true, service: true, payments: true },
      }),
    ]);

    return { upcoming, history };
  }

  async getClientBooking(client: { email?: string; phone?: string }, id: string) {
    const booking = await this.prisma.booking.findUnique({
      where: { id },
      include: { professional: { include: { user: true } }, service: true, payments: true },
    });
    if (!booking) throw new NotFoundException('Booking not found');

    const phone = client.phone ? normalizePhone(client.phone) : undefined;
    const emailOk = client.email && booking.clientEmail === client.email;
    const phoneOk = phone && booking.clientPhone === phone;
    if (!emailOk && !phoneOk) throw new NotFoundException('Booking not found');

    return booking;
  }

  private ensureWindowAllowed(operation: 'cancel' | 'reschedule', startAt: Date, windowHours: number) {
    if (windowHours <= 0) return;
    const now = Date.now();
    const limit = startAt.getTime() - windowHours * 60 * 60_000;
    if (now > limit) {
      const opLabel = operation === 'cancel' ? 'Cancelamento' : 'Reagendamento';
      throw new BadRequestException({
        reason: 'POLICY_WINDOW',
        message: `${opLabel} permitido até ${windowHours}h antes do horário.`,
        details: { operation, windowHours, startAt: startAt.toISOString() },
      });
    }
  }

  async cancelClientBooking(client: { email?: string; phone?: string }, id: string, reason?: string) {
    const booking = await this.getClientBooking(client, id);
    if (booking.status === 'CANCELED') return booking;
    if (booking.status === 'COMPLETED') throw new BadRequestException('Cannot cancel completed booking');

    this.ensureWindowAllowed('cancel', booking.startAt, this.config.get('CANCEL_WINDOW_HOURS'));

    const updated = await this.prisma.booking.update({
      where: { id },
      data: {
        status: 'CANCELED',
        canceledBy: 'CLIENT',
        canceledAt: new Date(),
        cancelReason: reason ?? 'CLIENT_CANCELED',
      },
    });

    await this.audit.log({
      actorRole: 'CLIENT',
      action: 'booking.cancel',
      entityType: 'Booking',
      entityId: updated.id,
      payload: { reason: updated.cancelReason },
    });

    if (booking.clientEmail) {
      this.notifications
        .bookingCanceled({
          to: booking.clientEmail,
          clientName: booking.clientName,
          professionalName: booking.professional.name,
          serviceName: booking.service.name,
          startAt: booking.startAt,
          reason: updated.cancelReason ?? undefined,
        })
        .catch((err) => this.logger.warn({ err, bookingId: booking.id }, 'cancel: failed to send client email'));
    }
    const professionalEmail = booking.professional.user?.email;
    if (professionalEmail) {
      this.notifications
        .bookingCanceled({
          to: professionalEmail,
          clientName: booking.clientName,
          professionalName: booking.professional.name,
          serviceName: booking.service.name,
          startAt: booking.startAt,
          reason: updated.cancelReason ?? undefined,
        })
        .catch((err) =>
          this.logger.warn({ err, bookingId: booking.id }, 'cancel: failed to send professional email'),
        );
    }

    return updated;
  }

  async cancelProfessionalBooking(userId: string, id: string, reason?: string) {
    const professional = await this.prisma.professional.findFirst({
      where: { userId },
      include: { user: true },
    });
    if (!professional) throw new BadRequestException('User is not linked to a professional');

    const booking = await this.prisma.booking.findUnique({
      where: { id },
      include: { professional: { include: { user: true } }, service: true },
    });
    if (!booking || booking.professionalId !== professional.id) throw new NotFoundException('Booking not found');
    if (booking.status === 'CANCELED') return booking;
    if (booking.status === 'COMPLETED') throw new BadRequestException('Cannot cancel completed booking');

    this.ensureWindowAllowed('cancel', booking.startAt, this.config.get('CANCEL_WINDOW_HOURS'));

    const updated = await this.prisma.booking.update({
      where: { id },
      data: {
        status: 'CANCELED',
        canceledBy: 'PROFESSIONAL',
        canceledAt: new Date(),
        cancelReason: reason ?? 'PROFESSIONAL_CANCELED',
      },
    });

    await this.audit.log({
      actorUserId: userId,
      actorRole: 'PROFESSIONAL',
      action: 'booking.cancel',
      entityType: 'Booking',
      entityId: updated.id,
      payload: { reason: updated.cancelReason },
    });

    if (booking.clientEmail) {
      this.notifications
        .bookingCanceled({
          to: booking.clientEmail,
          clientName: booking.clientName,
          professionalName: booking.professional.name,
          serviceName: booking.service.name,
          startAt: booking.startAt,
        })
        .catch((err) =>
          this.logger.warn({ err, bookingId: booking.id }, 'professional cancel: failed to send client email'),
        );
    }

    const professionalEmail = booking.professional.user?.email;
    if (professionalEmail) {
      this.notifications
        .bookingCanceled({
          to: professionalEmail,
          clientName: booking.clientName,
          professionalName: booking.professional.name,
          serviceName: booking.service.name,
          startAt: booking.startAt,
        })
        .catch((err) =>
          this.logger.warn(
            { err, bookingId: booking.id },
            'professional cancel: failed to send professional email',
          ),
        );
    }

    return updated;
  }

  async rescheduleClientBooking(client: { email?: string; phone?: string }, id: string, newStartAtIso: string) {
    const booking = await this.getClientBooking(client, id);
    if (booking.status === 'CANCELED') throw new BadRequestException('Cannot reschedule canceled booking');
    if (booking.status === 'COMPLETED') throw new BadRequestException('Cannot reschedule completed booking');

    this.ensureWindowAllowed('reschedule', booking.startAt, this.config.get('RESCHEDULE_WINDOW_HOURS'));

    const newStartAt = new Date(newStartAtIso);
    if (Number.isNaN(newStartAt.getTime())) throw new BadRequestException('Invalid startAt');

    const created = await this.prisma.$transaction(async (tx) => {
      const service = await tx.service.findUnique({ where: { id: booking.serviceId } });
      if (!service) throw new NotFoundException('Service not found');

      const professionalService = await tx.professionalService.findFirst({
        where: { professionalId: booking.professionalId, serviceId: booking.serviceId, isActive: true },
      });
      if (!professionalService) throw new BadRequestException('Service not available');

      const durationMinutes = toPositiveInt(
        professionalService.durationMinutes ??
          service.baseDurationMinutes ??
          this.config.get('SERVICE_DEFAULT_DURATION_MINUTES'),
      );
      const newEndAt = new Date(newStartAt.getTime() + durationMinutes * 60_000);

      const conflicts = await this.repo.findConflicts(tx, {
        professionalId: booking.professionalId,
        startAt: newStartAt,
        endAt: newEndAt,
        bufferMinutes: this.config.get('BOOKING_BUFFER_MINUTES'),
      });
      if (conflicts.length) throw new BadRequestException('Selected time is not available');

      await tx.booking.update({
        where: { id: booking.id },
        data: {
          status: 'CANCELED',
          canceledBy: 'CLIENT',
          canceledAt: new Date(),
          cancelReason: 'RESCHEDULED',
        },
      });

      const created = await tx.booking.create({
        data: {
          professionalId: booking.professionalId,
          serviceId: booking.serviceId,
          startAt: newStartAt,
          endAt: newEndAt,
          status: 'PENDING',
          priceCents: professionalService.priceCents,
          currency: booking.currency,
          clientName: booking.clientName,
          clientPhone: booking.clientPhone,
          clientEmail: booking.clientEmail,
          notes: booking.notes,
          rescheduledFromBookingId: booking.id,
        },
      });

      return created;
    });

    await this.audit.log({
      actorRole: 'CLIENT',
      action: 'booking.reschedule',
      entityType: 'Booking',
      entityId: created.id,
      payload: { rescheduledFromBookingId: booking.id },
    });

    if (booking.clientEmail) {
      this.notifications
        .bookingRescheduled({
          to: booking.clientEmail,
          clientName: booking.clientName,
          professionalName: booking.professional.name,
          serviceName: booking.service.name,
          startAt: created.startAt,
        })
        .catch((err) => this.logger.warn({ err, bookingId: booking.id }, 'reschedule: failed to send client email'));
    }
    const professionalEmail = booking.professional.user?.email;
    if (professionalEmail) {
      this.notifications
        .bookingRescheduled({
          to: professionalEmail,
          clientName: booking.clientName,
          professionalName: booking.professional.name,
          serviceName: booking.service.name,
          startAt: created.startAt,
        })
        .catch((err) =>
          this.logger.warn({ err, bookingId: booking.id }, 'reschedule: failed to send professional email'),
        );
    }

    return created;
  }

  async listProfessionalBookings(userId: string, input: { startAt: string; endAt: string }) {
    const professional = await this.prisma.professional.findFirst({ where: { userId } });
    if (!professional) throw new BadRequestException('User is not linked to a professional');

    const start = new Date(input.startAt);
    const end = new Date(input.endAt);
    if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || start >= end) {
      throw new BadRequestException('Invalid range');
    }

    return this.prisma.booking.findMany({
      where: { professionalId: professional.id, startAt: { gte: start, lt: end } },
      orderBy: { startAt: 'asc' },
      include: { service: true, payments: true },
    });
  }

  async setProfessionalBookingStatus(userId: string, bookingId: string, status: 'COMPLETED' | 'NO_SHOW') {
    const professional = await this.prisma.professional.findFirst({ where: { userId } });
    if (!professional) throw new BadRequestException('User is not linked to a professional');

    const booking = await this.prisma.booking.findUnique({ where: { id: bookingId } });
    if (!booking || booking.professionalId !== professional.id) throw new NotFoundException('Booking not found');
    if (booking.status === 'CANCELED') throw new BadRequestException('Cannot update canceled booking');

    const updated = await this.prisma.booking.update({ where: { id: bookingId }, data: { status } });
    await this.audit.log({
      actorRole: 'PROFESSIONAL',
      action: 'booking.status.update',
      entityType: 'Booking',
      entityId: updated.id,
      payload: { status },
    });
    return updated;
  }

  async listAdminBookings(input: { professionalId?: string; status?: string; from?: string; to?: string }) {
    const fromDate = input.from ? new Date(input.from) : undefined;
    const toDate = input.to ? new Date(input.to) : undefined;
    const status = input.status as BookingStatus | undefined;

    return this.prisma.booking.findMany({
      where: {
        ...(input.professionalId ? { professionalId: input.professionalId } : {}),
        ...(status ? { status } : {}),
        ...(fromDate || toDate
          ? {
              startAt: {
                ...(fromDate ? { gte: fromDate } : {}),
                ...(toDate ? { lte: toDate } : {}),
              },
            }
          : {}),
      },
      orderBy: { startAt: 'desc' },
      include: { professional: true, service: true, payments: true },
      take: 200,
    });
  }

  async setAdminBookingStatus(id: string, statusRaw?: string, reason?: string) {
    const booking = await this.prisma.booking.findUnique({ where: { id } });
    if (!booking) throw new NotFoundException('Booking not found');

    const status = statusRaw as BookingStatus | undefined;
    if (!status) throw new BadRequestException('Missing status');
    if (status === 'CONFIRMED') throw new BadRequestException('CONFIRMED cannot be set manually');

    const updated = await this.prisma.booking.update({
      where: { id },
      data:
        status === 'CANCELED'
          ? {
              status,
              canceledBy: 'ADMIN',
              canceledAt: new Date(),
              cancelReason: reason ?? 'ADMIN_CANCELED',
            }
          : { status },
    });

    await this.audit.log({
      actorRole: 'ADMIN',
      action: 'booking.status.update',
      entityType: 'Booking',
      entityId: updated.id,
      payload: { status, reason },
    });

    return updated;
  }
}

function toPositiveInt(value: unknown): number {
  const num = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(num) || num <= 0) return 60;
  return Math.floor(num);
}
