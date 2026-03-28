import { Controller, Get } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Env } from '../../common/configs/env.schema';

@Controller('public/policies')
export class PublicPoliciesController {
  constructor(private readonly config: ConfigService<Env, true>) {}

  @Get()
  get() {
    return {
      cancelWindowHours: this.config.get('CANCEL_WINDOW_HOURS'),
      rescheduleWindowHours: this.config.get('RESCHEDULE_WINDOW_HOURS'),
      noShowToleranceMinutes: this.config.get('NO_SHOW_TOLERANCE_MINUTES'),
      timezone: this.config.get('DEFAULT_TIMEZONE'),
    };
  }
}

