import { Inject, Injectable } from '@nestjs/common';
import type { MailProvider, SendMailInput } from './mail.types';

export const MAIL_PROVIDER = Symbol('MAIL_PROVIDER');

@Injectable()
export class MailService {
  constructor(@Inject(MAIL_PROVIDER) private readonly provider: MailProvider) {}

  send(input: SendMailInput) {
    return this.provider.send(input);
  }
}

