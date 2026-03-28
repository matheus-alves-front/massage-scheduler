import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as bcrypt from 'bcryptjs';
import { PrismaService } from '../../common/prisma/prisma.service';
import type { Env } from '../../common/configs/env.schema';
import { slugify } from '../../common/utils/slug';
import { AppLogger } from '../../common/observability/app-logger.service';
import { AuditService } from '../audit/audit.service';
import { NotificationsService } from '../notifications/notifications.service';
import { ProfessionalsRepository } from './repository/professionals.repository';

@Injectable()
export class ProfessionalsService {
  constructor(
    private readonly repo: ProfessionalsRepository,
    private readonly prisma: PrismaService,
    private readonly notifications: NotificationsService,
    private readonly config: ConfigService<Env, true>,
    private readonly logger: AppLogger,
    private readonly audit: AuditService,
  ) {}

  async createAccount(
    professionalId: string,
    input: { name?: string; email: string; password: string },
  ) {
    const professional = await this.prisma.professional.findUnique({ where: { id: professionalId } });
    if (!professional) throw new NotFoundException('Professional not found');
    if (professional.userId) throw new ConflictException('Professional already has an account');

    const email = input.email.trim().toLowerCase();
    const existing = await this.prisma.user.findUnique({ where: { email } });
    if (existing) throw new ConflictException('Email already in use');

    const passwordHash = await bcrypt.hash(input.password, 10);

    const created = await this.prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          name: (input.name?.trim() || professional.name).trim(),
          email,
          passwordHash,
          role: 'PROFESSIONAL',
        },
        select: { id: true, name: true, email: true, role: true, createdAt: true },
      });

      await tx.professional.update({
        where: { id: professionalId },
        data: { userId: user.id },
      });

      return user;
    });

    return created;
  }

  async listPublic(input: { page: number; pageSize: number; serviceId?: string; tag?: string }) {
    const [items, total] = await Promise.all([
      this.repo.findPublicMany(input),
      this.repo.countPublic({ serviceId: input.serviceId, tag: input.tag }),
    ]);
    return { items, total, page: input.page, pageSize: input.pageSize };
  }

  async getPublicBySlug(slug: string) {
    const professional = await this.repo.findPublicBySlug(slug);
    if (!professional) throw new NotFoundException('Professional not found');

    const summary = await this.prisma.review.aggregate({
      where: { professionalId: professional.id },
      _avg: { rating: true },
      _count: { rating: true },
    });

    return {
      ...professional,
      ratingSummary: {
        average: summary._avg.rating ?? 0,
        count: summary._count.rating ?? 0,
      },
    };
  }

  async listAdmin(input: { page: number; pageSize: number; q?: string; isActive?: boolean }) {
    const [items, total] = await Promise.all([
      this.repo.findAdminMany(input),
      this.repo.countAdmin({ q: input.q, isActive: input.isActive }),
    ]);
    return { items, total, page: input.page, pageSize: input.pageSize };
  }

  async getAdminById(id: string) {
    const professional = await this.repo.findAdminById(id);
    if (!professional) throw new NotFoundException('Professional not found');
    return professional;
  }

  async create(input: {
    name: string;
    slug?: string;
    bio?: string;
    avatarUrl?: string;
    tags?: string[];
    whatsappPhone?: string;
    whatsappUrl?: string;
    instagramUrl?: string;
    userId?: string;
  }) {
    const slug = (input.slug ?? slugify(input.name)).trim();
    if (!slug) throw new BadRequestException('Invalid slug');

    const existing = await this.repo.findBySlug(slug);
    if (existing) throw new BadRequestException('Slug already exists');

    const userId = input.userId?.trim() || undefined;
    if (userId) {
      const user = await this.prisma.user.findUnique({ where: { id: userId } });
      if (!user) throw new BadRequestException('User not found');
      if (user.role !== 'PROFESSIONAL') throw new BadRequestException('User must have role PROFESSIONAL');

      const linked = await this.prisma.professional.findFirst({ where: { userId } });
      if (linked) throw new BadRequestException('User is already linked to another professional');
    }

    return this.repo.create({
      name: input.name,
      slug,
      bio: input.bio,
      avatarUrl: input.avatarUrl,
      tags: input.tags,
      whatsappPhone: input.whatsappPhone,
      whatsappUrl: input.whatsappUrl,
      instagramUrl: input.instagramUrl,
      userId,
    });
  }

  async update(id: string, input: Record<string, unknown>) {
    const existing = await this.repo.findById(id);
    if (!existing) throw new NotFoundException('Professional not found');

    const slugRaw = typeof input.slug === 'string' ? input.slug : undefined;
    const slug = slugRaw ? slugify(slugRaw) : undefined;
    if (slug && slug !== existing.slug) {
      const taken = await this.repo.findBySlug(slug);
      if (taken) throw new BadRequestException('Slug already exists');
    }

    const userIdRaw = typeof input.userId === 'string' ? input.userId.trim() : undefined;
    const userId = userIdRaw === '' ? null : userIdRaw;
    if (userId) {
      const user = await this.prisma.user.findUnique({ where: { id: userId } });
      if (!user) throw new BadRequestException('User not found');
      if (user.role !== 'PROFESSIONAL') throw new BadRequestException('User must have role PROFESSIONAL');

      const linked = await this.prisma.professional.findFirst({ where: { userId } });
      if (linked && linked.id !== id) throw new BadRequestException('User is already linked to another professional');
    }

    return this.repo.update(id, {
      name: typeof input.name === 'string' ? input.name : undefined,
      slug,
      bio: typeof input.bio === 'string' ? input.bio : undefined,
      avatarUrl: typeof input.avatarUrl === 'string' ? input.avatarUrl : undefined,
      tags: Array.isArray(input.tags) ? (input.tags as string[]) : undefined,
      whatsappPhone: typeof input.whatsappPhone === 'string' ? input.whatsappPhone : undefined,
      whatsappUrl: typeof input.whatsappUrl === 'string' ? input.whatsappUrl : undefined,
      instagramUrl: typeof input.instagramUrl === 'string' ? input.instagramUrl : undefined,
      userId: typeof userId === 'string' || userId === null ? userId : undefined,
      isActive: typeof input.isActive === 'boolean' ? input.isActive : undefined,
    });
  }

  async activate(id: string) {
    const existing = await this.repo.findById(id);
    if (!existing) throw new NotFoundException('Professional not found');
    if (existing.isActive) return existing;
    return this.repo.update(id, { isActive: true });
  }

  async deactivate(id: string) {
    const existing = await this.repo.findById(id);
    if (!existing) throw new NotFoundException('Professional not found');
    if (!existing.isActive) return existing;

    const now = new Date();

    const result = await this.prisma.$transaction(async (tx) => {
      const updated = await tx.professional.update({
        where: { id },
        data: { isActive: false },
      });

      const futureBookings = await tx.booking.findMany({
        where: {
          professionalId: id,
          startAt: { gt: now },
          status: { in: ['PENDING', 'CONFIRMED'] },
        },
        select: { id: true, clientEmail: true, clientName: true },
      });

      if (futureBookings.length) {
        await tx.booking.updateMany({
          where: { id: { in: futureBookings.map((b) => b.id) } },
          data: {
            status: 'CANCELED',
            canceledBy: 'SYSTEM',
            canceledAt: now,
            cancelReason: 'PROFESSIONAL_DEACTIVATED',
          },
        });
      }

      return { updated, futureBookings };
    });

    for (const booking of result.futureBookings) {
      if (!booking.clientEmail) continue;
      this.notifications
        .professionalDeactivated({ to: booking.clientEmail, professionalName: existing.name })
        .catch((err) => this.logger.warn({ err, bookingId: booking.id }, 'deactivate: failed to send email'));
    }

    await this.audit.log({
      action: 'professional.deactivate',
      entityType: 'Professional',
      entityId: result.updated.id,
      payload: { canceledFutureBookings: result.futureBookings.length },
    });

    return result.updated;
  }
}
