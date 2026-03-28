import { BadRequestException, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import type { Env } from '../../common/configs/env.schema';
import { MailService } from '../../common/mail/mail.service';
import { normalizePhone } from '../../common/utils/phone';

@Injectable()
export class ClientAuthService {
  constructor(
    private readonly jwt: JwtService,
    private readonly config: ConfigService<Env, true>,
    private readonly mail: MailService,
  ) {}

  async sendMagicLink(input: { email?: string; phone?: string }) {
    const email = input.email?.trim() || undefined;
    const phone = input.phone ? normalizePhone(input.phone) : undefined;

    if (!email && !phone) throw new BadRequestException('Provide email or phone');
    if (!email) throw new BadRequestException('Email is required in this MVP (notifications via email)');

    const token = await this.jwt.signAsync(
      { email, phone, aud: 'client' },
      { expiresIn: this.config.get('CLIENT_TOKEN_EXPIRES_IN'), audience: 'client' },
    );

    const baseUrl = this.config.get('CLIENT_PORTAL_URL');
    const link = `${baseUrl}?token=${encodeURIComponent(token)}`;

    await this.mail.send({
      to: email,
      subject: 'Seu link de acesso',
      text: `Acesse seus agendamentos: ${link}`,
    });

    return { ok: true };
  }
}

