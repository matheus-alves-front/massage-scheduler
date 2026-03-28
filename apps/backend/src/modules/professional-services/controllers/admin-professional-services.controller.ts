import { Body, Controller, Get, Param, Patch, Post, Req, UseGuards } from '@nestjs/common';
import type { Request } from 'express';
import { JwtAuthGuard } from '../../../common/auth/jwt-auth.guard';
import { Roles } from '../../../common/auth/roles.decorator';
import { RolesGuard } from '../../../common/auth/roles.guard';
import { AuditService } from '../../audit/audit.service';
import { CreateProfessionalServiceDto } from '../dtos/create-professional-service.dto';
import { UpdateProfessionalServiceDto } from '../dtos/update-professional-service.dto';
import { ProfessionalServicesService } from '../professional-services.service';

type AuthedRequest = Request & { user?: { sub?: string } };

@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('ADMIN')
@Controller('admin/professionals/:professionalId/services')
export class AdminProfessionalServicesController {
  constructor(
    private readonly professionalServices: ProfessionalServicesService,
    private readonly audit: AuditService,
  ) {}

  @Get()
  list(@Param('professionalId') professionalId: string) {
    return this.professionalServices.listByProfessionalId(professionalId);
  }

  @Post()
  async create(
    @Req() req: AuthedRequest,
    @Param('professionalId') professionalId: string,
    @Body() dto: CreateProfessionalServiceDto,
  ) {
    const created = await this.professionalServices.createForProfessional(professionalId, dto);
    await this.audit.log({
      actorUserId: req.user?.sub,
      actorRole: 'ADMIN',
      action: 'professional_service.create',
      entityType: 'ProfessionalService',
      entityId: created.id,
      payload: { professionalId, serviceId: created.serviceId, priceCents: created.priceCents },
    });
    return created;
  }

  @Patch(':id')
  async update(
    @Req() req: AuthedRequest,
    @Param('professionalId') professionalId: string,
    @Param('id') id: string,
    @Body() dto: UpdateProfessionalServiceDto,
  ) {
    const updated = await this.professionalServices.updateForProfessional(professionalId, id, dto);
    await this.audit.log({
      actorUserId: req.user?.sub,
      actorRole: 'ADMIN',
      action: 'professional_service.update',
      entityType: 'ProfessionalService',
      entityId: updated.id,
      payload: { professionalId, priceCents: updated.priceCents, isActive: updated.isActive },
    });
    return updated;
  }
}

