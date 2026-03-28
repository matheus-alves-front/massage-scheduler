import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../common/prisma/prisma.service';

@Injectable()
export class ProfessionalsRepository {
  constructor(private readonly prisma: PrismaService) {}

  findAdminMany(input: { page: number; pageSize: number; q?: string; isActive?: boolean }) {
    const skip = (input.page - 1) * input.pageSize;
    return this.prisma.professional.findMany({
      where: {
        ...(typeof input.isActive === 'boolean' ? { isActive: input.isActive } : {}),
        ...(input.q
          ? {
              OR: [
                { name: { contains: input.q, mode: 'insensitive' } },
                { slug: { contains: input.q, mode: 'insensitive' } },
              ],
            }
          : {}),
      },
      orderBy: [{ createdAt: 'desc' }],
      skip,
      take: input.pageSize,
    });
  }

  countAdmin(input: { q?: string; isActive?: boolean }) {
    return this.prisma.professional.count({
      where: {
        ...(typeof input.isActive === 'boolean' ? { isActive: input.isActive } : {}),
        ...(input.q
          ? {
              OR: [
                { name: { contains: input.q, mode: 'insensitive' } },
                { slug: { contains: input.q, mode: 'insensitive' } },
              ],
            }
          : {}),
      },
    });
  }

  findAdminById(id: string) {
    return this.prisma.professional.findUnique({ where: { id } });
  }

  findPublicMany(input: {
    page: number;
    pageSize: number;
    serviceId?: string;
    tag?: string;
  }) {
    const skip = (input.page - 1) * input.pageSize;
    return this.prisma.professional.findMany({
      where: {
        isActive: true,
        ...(input.tag ? { tags: { has: input.tag } } : {}),
        ...(input.serviceId
          ? {
              services: {
                some: { serviceId: input.serviceId, isActive: true },
              },
            }
          : {}),
      },
      orderBy: { name: 'asc' },
      skip,
      take: input.pageSize,
      select: {
        id: true,
        name: true,
        slug: true,
        bio: true,
        avatarUrl: true,
        tags: true,
        whatsappPhone: true,
        whatsappUrl: true,
        instagramUrl: true,
      },
    });
  }

  countPublic(input: { serviceId?: string; tag?: string }) {
    return this.prisma.professional.count({
      where: {
        isActive: true,
        ...(input.tag ? { tags: { has: input.tag } } : {}),
        ...(input.serviceId
          ? { services: { some: { serviceId: input.serviceId, isActive: true } } }
          : {}),
      },
    });
  }

  findPublicBySlug(slug: string) {
    return this.prisma.professional.findFirst({
      where: { slug, isActive: true },
      select: {
        id: true,
        name: true,
        slug: true,
        bio: true,
        avatarUrl: true,
        tags: true,
        whatsappPhone: true,
        whatsappUrl: true,
        instagramUrl: true,
        services: {
          where: { isActive: true },
          select: {
            id: true,
            priceCents: true,
            durationMinutes: true,
            descriptionOverride: true,
            service: { select: { id: true, name: true, slug: true, description: true, baseDurationMinutes: true } },
          },
        },
      },
    });
  }

  findById(id: string) {
    return this.prisma.professional.findUnique({ where: { id } });
  }

  findBySlug(slug: string) {
    return this.prisma.professional.findUnique({ where: { slug } });
  }

  create(data: {
    name: string;
    slug: string;
    bio?: string;
    avatarUrl?: string;
    tags?: string[];
    whatsappPhone?: string;
    whatsappUrl?: string;
    instagramUrl?: string;
    userId?: string;
  }) {
    return this.prisma.professional.create({ data });
  }

  update(
    id: string,
    data: Partial<{
      name: string;
      slug: string;
      bio: string | null;
      avatarUrl: string | null;
      tags: string[];
      whatsappPhone: string | null;
      whatsappUrl: string | null;
      instagramUrl: string | null;
      userId: string | null;
      isActive: boolean;
    }>,
  ) {
    return this.prisma.professional.update({ where: { id }, data });
  }
}
