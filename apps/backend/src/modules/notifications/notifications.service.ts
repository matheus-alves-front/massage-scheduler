import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { DateTime } from 'luxon';
import type { Env } from '../../common/configs/env.schema';
import { MailService } from '../../common/mail/mail.service';

@Injectable()
export class NotificationsService {
  constructor(
    private readonly mail: MailService,
    private readonly config: ConfigService<Env, true>,
  ) {}

  private formatDateTime(isoUtc: Date) {
    const tz = this.config.get('DEFAULT_TIMEZONE');
    const dt = DateTime.fromJSDate(isoUtc, { zone: 'utc' }).setZone(tz);
    return dt.toFormat('dd/LL/yyyy HH:mm');
  }

  private policiesText() {
    const cancelWindow = this.config.get('CANCEL_WINDOW_HOURS');
    const rescheduleWindow = this.config.get('RESCHEDULE_WINDOW_HOURS');
    return `\n\nPolíticas:\n- Cancelamento: até ${cancelWindow}h antes\n- Reagendamento: até ${rescheduleWindow}h antes`;
  }

  async bookingConfirmed(input: { to: string; clientName: string; professionalName: string; serviceName: string; startAt: Date }) {
    await this.mail.send({
      to: input.to,
      subject: 'Agendamento confirmado',
      text: `Olá ${input.clientName}, seu agendamento foi confirmado.\n\nProfissional: ${input.professionalName}\nServiço: ${input.serviceName}\nData/hora: ${this.formatDateTime(
        input.startAt,
      )}${this.policiesText()}`,
    });
  }

  async bookingCanceled(input: { to: string; clientName: string; professionalName: string; serviceName: string; startAt: Date; reason?: string }) {
    await this.mail.send({
      to: input.to,
      subject: 'Agendamento cancelado',
      text: `Olá ${input.clientName}, seu agendamento foi cancelado.\n\nProfissional: ${input.professionalName}\nServiço: ${input.serviceName}\nData/hora: ${this.formatDateTime(
        input.startAt,
      )}\nMotivo: ${input.reason ?? '—'}${this.policiesText()}`,
    });
  }

  async bookingRescheduled(input: { to: string; clientName: string; professionalName: string; serviceName: string; startAt: Date }) {
    await this.mail.send({
      to: input.to,
      subject: 'Agendamento reagendado',
      text: `Olá ${input.clientName}, seu agendamento foi reagendado.\n\nProfissional: ${input.professionalName}\nServiço: ${input.serviceName}\nNova data/hora: ${this.formatDateTime(
        input.startAt,
      )}${this.policiesText()}`,
    });
  }

  async professionalDeactivated(input: { to: string; professionalName: string }) {
    const whatsapp = this.config.get('PUBLIC_WHATSAPP_NUMBER');
    await this.mail.send({
      to: input.to,
      subject: 'Agendamento cancelado',
      text: `Nossa profissional ${input.professionalName} esta indisponivel para atende-la, Entre em contato com o whatsapp do numero ${whatsapp} para reagendar.`,
    });
  }
}
