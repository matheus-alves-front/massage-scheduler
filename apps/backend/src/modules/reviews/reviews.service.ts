import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../common/prisma/prisma.service';
import { normalizePhone } from '../../common/utils/phone';
import { AuditService } from '../audit/audit.service';

@Injectable()
export class ReviewsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  async create(client: { email?: string; phone?: string }, input: { bookingId: string; rating: number; comment?: string }) {
    const booking = await this.prisma.booking.findUnique({ where: { id: input.bookingId } });
    if (!booking) throw new NotFoundException('Booking not found');
    if (booking.status !== 'COMPLETED') throw new BadRequestException('Booking is not COMPLETED');

    const phone = client.phone ? normalizePhone(client.phone) : undefined;
    const emailOk = client.email && booking.clientEmail === client.email;
    const phoneOk = phone && booking.clientPhone === phone;
    if (!emailOk && !phoneOk) throw new NotFoundException('Booking not found');

    try {
      const created = await this.prisma.review.create({
        data: {
          bookingId: booking.id,
          professionalId: booking.professionalId,
          rating: input.rating,
          comment: input.comment,
        },
      });

      await this.audit.log({
        actorRole: 'CLIENT',
        action: 'review.create',
        entityType: 'Review',
        entityId: created.id,
        payload: { bookingId: booking.id, professionalId: booking.professionalId, rating: created.rating },
      });

      return created;
    } catch {
      throw new BadRequestException('Review already exists for this booking');
    }
  }

  async listByProfessionalSlug(slug: string, input: { page: number; pageSize: number }) {
    const professional = await this.prisma.professional.findUnique({ where: { slug } });
    if (!professional) throw new NotFoundException('Professional not found');

    const skip = (input.page - 1) * input.pageSize;
    const [items, total] = await Promise.all([
      this.prisma.review.findMany({
        where: { professionalId: professional.id },
        orderBy: { createdAt: 'desc' },
        skip,
        take: input.pageSize,
      }),
      this.prisma.review.count({ where: { professionalId: professional.id } }),
    ]);
    return { items, total, page: input.page, pageSize: input.pageSize };
  }

  async ratingSummary(slug: string) {
    const professional = await this.prisma.professional.findUnique({ where: { slug } });
    if (!professional) throw new NotFoundException('Professional not found');

    const summary = await this.prisma.review.aggregate({
      where: { professionalId: professional.id },
      _avg: { rating: true },
      _count: { rating: true },
    });
    return { average: summary._avg.rating ?? 0, count: summary._count.rating ?? 0 };
  }
}
