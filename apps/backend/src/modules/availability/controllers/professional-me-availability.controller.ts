import { Body, Controller, Delete, Get, Param, Patch, Post, Req, UseGuards } from '@nestjs/common';
import type { Request } from 'express';
import { JwtAuthGuard } from '../../../common/auth/jwt-auth.guard';
import { Roles } from '../../../common/auth/roles.decorator';
import { RolesGuard } from '../../../common/auth/roles.guard';
import { AuditService } from '../../audit/audit.service';
import { CreateAvailabilityExceptionDto } from '../dtos/create-availability-exception.dto';
import { CreateAvailabilityRuleDto } from '../dtos/create-availability-rule.dto';
import { CreateManualBlockDto } from '../dtos/create-manual-block.dto';
import { UpdateAvailabilityRuleDto } from '../dtos/update-availability-rule.dto';
import { AvailabilityService } from '../availability.service';

type AuthedRequest = Request & { user?: { sub?: string } };

@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('PROFESSIONAL')
@Controller('professionals/me/availability')
export class ProfessionalMeAvailabilityController {
  constructor(
    private readonly availability: AvailabilityService,
    private readonly audit: AuditService,
  ) {}

  @Get()
  get(@Req() req: AuthedRequest) {
    return this.availability.getMyAvailability(req.user?.sub as string);
  }

  @Post('rules')
  async createRule(@Req() req: AuthedRequest, @Body() dto: CreateAvailabilityRuleDto) {
    const created = await this.availability.createRule(req.user?.sub as string, dto);
    await this.audit.log({
      actorUserId: req.user?.sub,
      actorRole: 'PROFESSIONAL',
      action: 'availability.rule.create',
      entityType: 'AvailabilityRule',
      entityId: created.id,
    });
    return created;
  }

  @Patch('rules/:id')
  async updateRule(@Req() req: AuthedRequest, @Param('id') id: string, @Body() dto: UpdateAvailabilityRuleDto) {
    const updated = await this.availability.updateRule(req.user?.sub as string, id, dto);
    await this.audit.log({
      actorUserId: req.user?.sub,
      actorRole: 'PROFESSIONAL',
      action: 'availability.rule.update',
      entityType: 'AvailabilityRule',
      entityId: updated.id,
    });
    return updated;
  }

  @Delete('rules/:id')
  async deleteRule(@Req() req: AuthedRequest, @Param('id') id: string) {
    const deleted = await this.availability.deleteRule(req.user?.sub as string, id);
    await this.audit.log({
      actorUserId: req.user?.sub,
      actorRole: 'PROFESSIONAL',
      action: 'availability.rule.delete',
      entityType: 'AvailabilityRule',
      entityId: deleted.id,
    });
    return deleted;
  }

  @Post('exceptions')
  async createException(@Req() req: AuthedRequest, @Body() dto: CreateAvailabilityExceptionDto) {
    const created = await this.availability.createException(req.user?.sub as string, dto);
    await this.audit.log({
      actorUserId: req.user?.sub,
      actorRole: 'PROFESSIONAL',
      action: 'availability.exception.create',
      entityType: 'AvailabilityException',
      entityId: created.id,
    });
    return created;
  }

  @Delete('exceptions/:id')
  async deleteException(@Req() req: AuthedRequest, @Param('id') id: string) {
    const deleted = await this.availability.deleteException(req.user?.sub as string, id);
    await this.audit.log({
      actorUserId: req.user?.sub,
      actorRole: 'PROFESSIONAL',
      action: 'availability.exception.delete',
      entityType: 'AvailabilityException',
      entityId: deleted.id,
    });
    return deleted;
  }

  @Post('blocks')
  async createBlock(@Req() req: AuthedRequest, @Body() dto: CreateManualBlockDto) {
    const created = await this.availability.createManualBlock(req.user?.sub as string, dto);
    await this.audit.log({
      actorUserId: req.user?.sub,
      actorRole: 'PROFESSIONAL',
      action: 'availability.block.create',
      entityType: 'ManualBlock',
      entityId: created.id,
    });
    return created;
  }

  @Delete('blocks/:id')
  async deleteBlock(@Req() req: AuthedRequest, @Param('id') id: string) {
    const deleted = await this.availability.deleteManualBlock(req.user?.sub as string, id);
    await this.audit.log({
      actorUserId: req.user?.sub,
      actorRole: 'PROFESSIONAL',
      action: 'availability.block.delete',
      entityType: 'ManualBlock',
      entityId: deleted.id,
    });
    return deleted;
  }
}
