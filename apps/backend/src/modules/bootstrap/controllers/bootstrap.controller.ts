import { Body, Controller, Headers, Post } from '@nestjs/common';
import { BootstrapService } from '../bootstrap.service';
import { CreateAdminDto } from '../dtos/create-admin.dto';

@Controller('internal/bootstrap')
export class BootstrapController {
  constructor(private readonly bootstrap: BootstrapService) {}

  @Post('admins')
  createAdmin(@Headers('x-bootstrap-token') token: string | undefined, @Body() dto: CreateAdminDto) {
    return this.bootstrap.createAdmin({ token, ...dto });
  }
}

