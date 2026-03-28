import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../common/prisma/prisma.service';
import { ProfessionalServicesRepository } from './repository/professional-services.repository';

@Injectable()
export class ProfessionalServicesService {
  constructor(
    private readonly repo: ProfessionalServicesRepository,
    private readonly prisma: PrismaService,
  ) {}

  listPublicByProfessionalSlug(slug: string) {
    return this.repo.findPublicByProfessionalSlug(slug);
  }

  private async getProfessionalIdForUser(userId: string): Promise<string> {
    const professional = await this.prisma.professional.findFirst({ where: { userId } });
    if (!professional) throw new BadRequestException('User is not linked to a professional');
    return professional.id;
  }

  async listMyServices(userId: string) {
    const professionalId = await this.getProfessionalIdForUser(userId);
    return this.repo.findManyByProfessionalId(professionalId);
  }

  listByProfessionalId(professionalId: string) {
    return this.repo.findManyByProfessionalId(professionalId);
  }

  async createForProfessional(
    professionalId: string,
    input: { serviceId: string; priceCents: number; durationMinutes?: number; descriptionOverride?: string },
  ) {
    const professional = await this.prisma.professional.findUnique({ where: { id: professionalId } });
    if (!professional) throw new NotFoundException('Professional not found');

    const service = await this.prisma.service.findUnique({ where: { id: input.serviceId } });
    if (!service) throw new NotFoundException('Service not found');

    const existing = await this.prisma.professionalService.findFirst({
      where: { professionalId, serviceId: input.serviceId },
    });
    if (existing) throw new BadRequestException('Service already linked');

    if (input.priceCents <= 0) throw new BadRequestException('Invalid priceCents');
    if (input.durationMinutes !== undefined && input.durationMinutes <= 0) {
      throw new BadRequestException('Invalid durationMinutes');
    }

    return this.repo.create({
      professionalId,
      serviceId: input.serviceId,
      priceCents: input.priceCents,
      durationMinutes: input.durationMinutes,
      descriptionOverride: input.descriptionOverride,
    });
  }

  async updateForProfessional(
    professionalId: string,
    id: string,
    input: { priceCents?: number; durationMinutes?: number; descriptionOverride?: string; isActive?: boolean },
  ) {
    const existing = await this.repo.findById(id);
    if (!existing || existing.professionalId !== professionalId) {
      throw new NotFoundException('ProfessionalService not found');
    }

    if (input.priceCents !== undefined && input.priceCents <= 0) {
      throw new BadRequestException('Invalid priceCents');
    }
    if (input.durationMinutes !== undefined && input.durationMinutes <= 0) {
      throw new BadRequestException('Invalid durationMinutes');
    }
    return this.repo.update(id, {
      priceCents: input.priceCents,
      durationMinutes: input.durationMinutes ?? undefined,
      descriptionOverride: input.descriptionOverride ?? undefined,
      isActive: input.isActive,
    });
  }

  async createMyService(
    userId: string,
    input: { serviceId: string; priceCents: number; durationMinutes?: number; descriptionOverride?: string },
  ) {
    const professionalId = await this.getProfessionalIdForUser(userId);

    const service = await this.prisma.service.findUnique({ where: { id: input.serviceId } });
    if (!service) throw new NotFoundException('Service not found');

    const existing = await this.prisma.professionalService.findFirst({
      where: { professionalId, serviceId: input.serviceId },
    });
    if (existing) throw new BadRequestException('Service already linked');

    if (input.priceCents <= 0) throw new BadRequestException('Invalid priceCents');
    if (input.durationMinutes !== undefined && input.durationMinutes <= 0) {
      throw new BadRequestException('Invalid durationMinutes');
    }

    return this.repo.create({
      professionalId,
      serviceId: input.serviceId,
      priceCents: input.priceCents,
      durationMinutes: input.durationMinutes,
      descriptionOverride: input.descriptionOverride,
    });
  }

  async updateMyService(
    userId: string,
    id: string,
    input: { priceCents?: number; durationMinutes?: number; descriptionOverride?: string; isActive?: boolean },
  ) {
    const professionalId = await this.getProfessionalIdForUser(userId);
    const existing = await this.repo.findById(id);
    if (!existing || existing.professionalId !== professionalId) {
      throw new NotFoundException('ProfessionalService not found');
    }

    if (input.priceCents !== undefined && input.priceCents <= 0) {
      throw new BadRequestException('Invalid priceCents');
    }
    if (input.durationMinutes !== undefined && input.durationMinutes <= 0) {
      throw new BadRequestException('Invalid durationMinutes');
    }

    return this.repo.update(id, {
      priceCents: input.priceCents,
      durationMinutes: input.durationMinutes ?? undefined,
      descriptionOverride: input.descriptionOverride ?? undefined,
      isActive: input.isActive,
    });
  }
}
