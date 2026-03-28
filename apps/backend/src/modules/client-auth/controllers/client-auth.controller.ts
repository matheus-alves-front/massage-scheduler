import { Body, Controller, Post } from '@nestjs/common';
import { RequestMagicLinkDto } from '../dtos/request-magic-link.dto';
import { ClientAuthService } from '../client-auth.service';

@Controller('public/client')
export class ClientAuthController {
  constructor(private readonly clientAuth: ClientAuthService) {}

  @Post('magic-link')
  sendMagicLink(@Body() dto: RequestMagicLinkDto) {
    return this.clientAuth.sendMagicLink(dto);
  }
}

