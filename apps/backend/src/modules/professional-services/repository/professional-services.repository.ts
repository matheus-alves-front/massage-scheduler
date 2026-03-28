import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../common/prisma/prisma.service';

@Injectable()
export class ProfessionalServicesRepository {
  constructor(private readonly prisma: PrismaService) {}

  findPublicByProfessionalSlug(slug: string) {
    return this.prisma.professionalService.findMany({
      where: { isActive: true, professional: { slug, isActive: true }, service: { isActive: true } },
      orderBy: { service: { name: 'asc' } },
      select: {
        id: true,
        priceCents: true,
        durationMinutes: true,
        descriptionOverride: true,
        service: { select: { id: true, name: true, slug: true, description: true, baseDurationMinutes: true } },
      },
    });
  }

  findManyByProfessionalId(professionalId: string) {
    return this.prisma.professionalService.findMany({
      where: { professionalId },
      orderBy: { service: { name: 'asc' } },
      select: {
        id: true,
        professionalId: true,
        serviceId: true,
        isActive: true,
        priceCents: true,
        durationMinutes: true,
        descriptionOverride: true,
        service: { select: { id: true, name: true, slug: true, description: true, baseDurationMinutes: true } },
      },
    });
  }

  create(data: {
    professionalId: string;
    serviceId: string;
    priceCents: number;
    durationMinutes?: number;
    descriptionOverride?: string;
  }) {
    return this.prisma.professionalService.create({ data });
  }

  findById(id: string) {
    return this.prisma.professionalService.findUnique({ where: { id } });
  }

  update(
    id: string,
    data: Partial<{
      priceCents: number;
      durationMinutes: number | null;
      descriptionOverride: string | null;
      isActive: boolean;
    }>,
  ) {
    return this.prisma.professionalService.update({ where: { id }, data });
  }
}
