import { Body, ConflictException, Controller, Param, Post, Req, UseGuards } from '@nestjs/common';
import type { Request } from 'express';
import { JwtAuthGuard } from '../../../common/auth/jwt-auth.guard';
import { Roles } from '../../../common/auth/roles.decorator';
import { RolesGuard } from '../../../common/auth/roles.guard';
import { AuditService } from '../../audit/audit.service';
import { CreateProfessionalAccountDto } from '../dtos/create-professional-account.dto';
import { ProfessionalsService } from '../professionals.service';

type AuthedRequest = Request & { user?: { sub?: string } };

@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('ADMIN')
@Controller('admin/professionals')
export class AdminProfessionalAccountsController {
  constructor(
    private readonly professionals: ProfessionalsService,
    private readonly audit: AuditService,
  ) {}

  @Post(':id/account')
  async createAccount(
    @Req() req: AuthedRequest,
    @Param('id') professionalId: string,
    @Body() dto: CreateProfessionalAccountDto,
  ) {
    try {
      const created = await this.professionals.createAccount(professionalId, dto);
      await this.audit.log({
        actorUserId: req.user?.sub,
        actorRole: 'ADMIN',
        action: 'professional.account.create',
        entityType: 'User',
        entityId: created.id,
        payload: { professionalId, email: created.email, role: created.role },
      });
      return created;
    } catch (e) {
      if (e instanceof ConflictException) throw e;
      throw e;
    }
  }
}

