import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import nodemailer from 'nodemailer';
import type { Env } from '../configs/env.schema';
import type { MailProvider, SendMailInput } from './mail.types';

@Injectable()
export class SmtpMailProvider implements MailProvider {
  private readonly transporter: nodemailer.Transporter;

  constructor(private readonly config: ConfigService<Env, true>) {
    const host = config.get('SMTP_HOST');
    const port = config.get('SMTP_PORT');
    const user = config.get('SMTP_USER');
    const pass = config.get('SMTP_PASS');

    this.transporter = nodemailer.createTransport({
      host,
      port,
      auth: user && pass ? { user, pass } : undefined,
    });
  }

  async send(input: SendMailInput): Promise<void> {
    const from = this.config.get('SMTP_FROM');
    await this.transporter.sendMail({
      from,
      to: input.to,
      subject: input.subject,
      text: input.text,
      html: input.html,
    });
  }
}

