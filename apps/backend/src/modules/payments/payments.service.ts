import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../../common/prisma/prisma.service';
import { NotificationsService } from '../notifications/notifications.service';
import { AppLogger } from '../../common/observability/app-logger.service';
import { AuditService } from '../audit/audit.service';
import type { Env } from '../../common/configs/env.schema';
import { MockPaymentsProvider } from '../../common/payments/providers/mock-payments.provider';
import { StripePaymentsProvider } from '../../common/payments/providers/stripe-payments.provider';

@Injectable()
export class PaymentsAppService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService<Env, true>,
    private readonly mock: MockPaymentsProvider,
    private readonly stripe: StripePaymentsProvider,
    private readonly notifications: NotificationsService,
    private readonly audit: AuditService,
    private readonly logger: AppLogger,
  ) {}

  private providerByName(name: string) {
    if (name === 'stripe') return this.stripe;
    return this.mock;
  }

  getAvailableMethods() {
    const providerName = this.config.get('PAYMENTS_PROVIDER');
    // MVP: o provider mock suporta o fluxo completo; Stripe/ApplePay ficam preparados.
    return {
      provider: providerName,
      methods: ['PIX', 'CARD', 'APPLE_PAY'] as Array<'PIX' | 'CARD' | 'APPLE_PAY'>,
    };
  }

  async createPayment(input: { bookingId: string; method: 'PIX' | 'CARD' | 'APPLE_PAY' }) {
    const booking = await this.prisma.booking.findUnique({
      where: { id: input.bookingId },
      include: { professional: { include: { user: true } }, service: true },
    });
    if (!booking) throw new NotFoundException('Booking not found');
    if (booking.status !== 'PENDING') throw new BadRequestException('Booking is not PENDING');

    const providerName = this.config.get('PAYMENTS_PROVIDER');
    const provider = this.providerByName(providerName);
    const created = await provider.createPayment({
      bookingId: booking.id,
      amountCents: booking.priceCents,
      currency: booking.currency,
      method: input.method,
    });

    const payment = await this.prisma.payment.create({
      data: {
        bookingId: booking.id,
        provider: created.provider === 'stripe' ? 'STRIPE' : 'MOCK',
        providerPaymentId: created.providerPaymentId,
        method: input.method,
        status: created.status,
        amountCents: booking.priceCents,
        currency: booking.currency,
      },
    });

    await this.audit.log({
      action: 'payment.create',
      entityType: 'Payment',
      entityId: payment.id,
      payload: { bookingId: booking.id, provider: payment.provider, method: payment.method },
    });

    return { payment, providerPayload: created };
  }

  async getPaymentStatus(bookingId: string) {
    const payment = await this.prisma.payment.findFirst({
      where: { bookingId },
      orderBy: { createdAt: 'desc' },
    });
    if (!payment) throw new NotFoundException('Payment not found');
    return payment;
  }

  async handleWebhook(input: { provider: string; rawBody: Buffer; headers: Record<string, unknown> }) {
    const provider = this.providerByName(input.provider);
    const parsed = provider.parseWebhook({ rawBody: input.rawBody, headers: input.headers });
    const providerEnum = parsed.provider === 'stripe' ? 'STRIPE' : 'MOCK';

    const result = await this.prisma.$transaction(async (tx) => {
      try {
        await tx.webhookEvent.create({
          data: {
            provider: providerEnum,
            eventId: parsed.eventId,
          },
        });
      } catch {
        return { duplicated: true };
      }

      if (!parsed.providerPaymentId) return { ok: true, missingProviderPaymentId: true };

      const payment = await tx.payment.findFirst({
        where: { provider: providerEnum, providerPaymentId: parsed.providerPaymentId },
        include: { booking: { include: { professional: { include: { user: true } }, service: true } } },
      });
      if (!payment) return { ok: true, missingPayment: true };

      await tx.payment.update({
        where: { id: payment.id },
        data: { status: parsed.mappedStatus },
      });

      await tx.auditLog.create({
        data: {
          action: 'payment.webhook.status',
          entityType: 'Payment',
          entityId: payment.id,
          payloadJson: { status: parsed.mappedStatus, provider: providerEnum, eventId: parsed.eventId } as never,
        },
      });

      let bookingUpdated = false;
      if (parsed.mappedStatus === 'PAID' && payment.booking.status === 'PENDING') {
        await tx.booking.update({ where: { id: payment.bookingId }, data: { status: 'CONFIRMED' } });
        bookingUpdated = true;
      }

      return { ok: true, paymentId: payment.id, bookingId: payment.bookingId, bookingUpdated };
    });

    if ('duplicated' in result && result.duplicated) return result;

    if (result.bookingUpdated && result.bookingId) {
      const booking = await this.prisma.booking.findUnique({
        where: { id: result.bookingId },
        include: { professional: { include: { user: true } }, service: true },
      });
      if (booking?.clientEmail) {
        this.notifications
          .bookingConfirmed({
            to: booking.clientEmail,
            clientName: booking.clientName,
            professionalName: booking.professional.name,
            serviceName: booking.service.name,
            startAt: booking.startAt,
          })
          .catch((err) => this.logger.warn({ err, bookingId: booking.id }, 'payment webhook: failed to send client email'));
      }
      const professionalEmail = booking?.professional.user?.email;
      if (professionalEmail) {
        this.notifications
          .bookingConfirmed({
            to: professionalEmail,
            clientName: booking?.clientName ?? '',
            professionalName: booking?.professional.name ?? '',
            serviceName: booking?.service.name ?? '',
            startAt: booking?.startAt ?? new Date(),
          })
          .catch((err) =>
            this.logger.warn({ err, bookingId: booking?.id }, 'payment webhook: failed to send professional email'),
          );
      }
    }

    return result;
  }
}
