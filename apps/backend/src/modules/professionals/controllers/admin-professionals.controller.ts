import { Body, Controller, Get, Param, Patch, Post, Query, Req, UseGuards } from '@nestjs/common';
import type { Request } from 'express';
import { JwtAuthGuard } from '../../../common/auth/jwt-auth.guard';
import { Roles } from '../../../common/auth/roles.decorator';
import { RolesGuard } from '../../../common/auth/roles.guard';
import { AuditService } from '../../audit/audit.service';
import { CreateProfessionalDto } from '../dtos/create-professional.dto';
import { UpdateProfessionalDto } from '../dtos/update-professional.dto';
import { ProfessionalsService } from '../professionals.service';

type AuthedRequest = Request & { user?: { sub?: string } };

@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('ADMIN')
@Controller('admin/professionals')
export class AdminProfessionalsController {
  constructor(
    private readonly professionals: ProfessionalsService,
    private readonly audit: AuditService,
  ) {}

  @Post()
  async create(@Req() req: AuthedRequest, @Body() dto: CreateProfessionalDto) {
    const created = await this.professionals.create(dto);
    await this.audit.log({
      actorUserId: req.user?.sub,
      actorRole: 'ADMIN',
      action: 'professional.create',
      entityType: 'Professional',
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
    const isActive =
      isActiveRaw === 'true' ? true : isActiveRaw === 'false' ? false : undefined;

    return this.professionals.listAdmin({
      page: Math.max(1, page),
      pageSize: Math.min(200, Math.max(1, pageSize)),
      q,
      isActive,
    });
  }

  @Get(':id')
  get(@Param('id') id: string) {
    return this.professionals.getAdminById(id);
  }

  @Patch(':id')
  async update(@Req() req: AuthedRequest, @Param('id') id: string, @Body() dto: UpdateProfessionalDto) {
    const updated = await this.professionals.update(id, dto as unknown as Record<string, unknown>);
    await this.audit.log({
      actorUserId: req.user?.sub,
      actorRole: 'ADMIN',
      action: 'professional.update',
      entityType: 'Professional',
      entityId: updated.id,
    });
    return updated;
  }

  @Patch(':id/activate')
  async activate(@Req() req: AuthedRequest, @Param('id') id: string) {
    const updated = await this.professionals.activate(id);
    await this.audit.log({
      actorUserId: req.user?.sub,
      actorRole: 'ADMIN',
      action: 'professional.activate',
      entityType: 'Professional',
      entityId: updated.id,
    });
    return updated;
  }

  @Patch(':id/deactivate')
  async deactivate(@Req() req: AuthedRequest, @Param('id') id: string) {
    const updated = await this.professionals.deactivate(id);
    await this.audit.log({
      actorUserId: req.user?.sub,
      actorRole: 'ADMIN',
      action: 'professional.deactivate',
      entityType: 'Professional',
      entityId: updated.id,
    });
    return updated;
  }
}
