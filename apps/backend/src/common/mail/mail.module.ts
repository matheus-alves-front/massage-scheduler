import { Global, Module } from '@nestjs/common';
import { MAIL_PROVIDER, MailService } from './mail.service';
import { SmtpMailProvider } from './smtp-mail.provider';

@Global()
@Module({
  providers: [
    MailService,
    SmtpMailProvider,
    {
      provide: MAIL_PROVIDER,
      useExisting: SmtpMailProvider,
    },
  ],
  exports: [MailService],
})
export class MailModule {}

