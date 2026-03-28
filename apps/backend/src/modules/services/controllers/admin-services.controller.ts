import { Body, Controller, Delete, Get, Param, Patch, Post, Query, Req, UseGuards } from '@nestjs/common';
import type { Request } from 'express';
import { JwtAuthGuard } from '../../../common/auth/jwt-auth.guard';
import { Roles } from '../../../common/auth/roles.decorator';
import { RolesGuard } from '../../../common/auth/roles.guard';
import { AuditService } from '../../audit/audit.service';
import { CreateServiceDto } from '../dtos/create-service.dto';
import { UpdateServiceDto } from '../dtos/update-service.dto';
import { ServicesService } from '../services.service';

type AuthedRequest = Request & { user?: { sub?: string } };

@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('ADMIN')
@Controller('admin/services')
export class AdminServicesController {
  constructor(
    private readonly services: ServicesService,
    private readonly audit: AuditService,
  ) {}

  @Post()
  async create(@Req() req: AuthedRequest, @Body() dto: CreateServiceDto) {
    const created = await this.services.create(dto);
    await this.audit.log({
      actorUserId: req.user?.sub,
      actorRole: 'ADMIN',
      action: 'service.create',
      entityType: 'Service',
      entityId: created.id,
    });
    return created;
  }

  @Get()
  list(
    @Query('page') pageRaw?: string,
    @Query('pageSize') pageSizeRaw?: string,
    @Query('q') q?: string,
    @Query('isActive') isActiveRaw?: string,
  ) {
    const page = pageRaw ? Number(pageRaw) : 1;
    const pageSize = pageSizeRaw ? Number(pageSizeRaw) : 50;
    const isActive = isActiveRaw === 'true' ? true : isActiveRaw === 'false' ? false : undefined;

    return this.services.listAdmin({
      page: Math.max(1, page),
      pageSize: Math.min(200, Math.max(1, pageSize)),
      q,
      isActive,
    });
  }

  @Get(':id')
  get(@Param('id') id: string) {
    return this.services.getAdminById(id);
  }

  @Patch(':id')
  async update(@Req() req: AuthedRequest, @Param('id') id: string, @Body() dto: UpdateServiceDto) {
    const updated = await this.services.update(id, dto);
    await this.audit.log({
      actorUserId: req.user?.sub,
      actorRole: 'ADMIN',
      action: 'service.update',
      entityType: 'Service',
      entityId: updated.id,
    });
    return updated;
  }

  @Delete(':id')
  async softDelete(@Req() req: AuthedRequest, @Param('id') id: string) {
    const updated = await this.services.update(id, { isActive: false });
    await this.audit.log({
      actorUserId: req.user?.sub,
      actorRole: 'ADMIN',
      action: 'service.delete',
      entityType: 'Service',
      entityId: updated.id,
    });
    return updated;
  }
}
