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
@Roles('PROFESSIONAL')
@Controller('professionals/me/services')
export class ProfessionalMeServicesController {
  constructor(
    private readonly professionalServices: ProfessionalServicesService,
    private readonly audit: AuditService,
  ) {}

  @Get()
  list(@Req() req: AuthedRequest) {
    return this.professionalServices.listMyServices(req.user?.sub as string);
  }

  @Post()
  async create(@Req() req: AuthedRequest, @Body() dto: CreateProfessionalServiceDto) {
    const created = await this.professionalServices.createMyService(req.user?.sub as string, dto);
    await this.audit.log({
      actorUserId: req.user?.sub,
      actorRole: 'PROFESSIONAL',
      action: 'professional_service.create',
      entityType: 'ProfessionalService',
      entityId: created.id,
      payload: { serviceId: created.serviceId, priceCents: created.priceCents },
    });
    return created;
  }

  @Patch(':id')
  async update(@Req() req: AuthedRequest, @Param('id') id: string, @Body() dto: UpdateProfessionalServiceDto) {
    const updated = await this.professionalServices.updateMyService(req.user?.sub as string, id, dto);
    await this.audit.log({
      actorUserId: req.user?.sub,
      actorRole: 'PROFESSIONAL',
      action: 'professional_service.update',
      entityType: 'ProfessionalService',
      entityId: updated.id,
      payload: { priceCents: updated.priceCents, isActive: updated.isActive },
    });
    return updated;
  }
}
