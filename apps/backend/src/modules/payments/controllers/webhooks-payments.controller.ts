import { Controller, Param, Post, Req } from '@nestjs/common';
import type { Request } from 'express';
import { SkipThrottle } from '@nestjs/throttler';
import { PaymentsAppService } from '../payments.service';

type RawBodyRequest = Request & { rawBody?: Buffer };

@Controller('webhooks/payments')
export class WebhooksPaymentsController {
  constructor(private readonly payments: PaymentsAppService) {}

  @SkipThrottle()
  @Post(':provider')
  handle(@Param('provider') provider: string, @Req() req: RawBodyRequest) {
    const rawBody = req.rawBody ?? Buffer.from(JSON.stringify(req.body ?? {}));
    return this.payments.handleWebhook({ provider, rawBody, headers: req.headers as Record<string, unknown> });
  }
}
