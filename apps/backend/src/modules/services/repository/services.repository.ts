import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../common/prisma/prisma.service';

@Injectable()
export class ServicesRepository {
  constructor(private readonly prisma: PrismaService) {}

  listAdmin(input: { page: number; pageSize: number; q?: string; isActive?: boolean }) {
    const skip = (input.page - 1) * input.pageSize;
    return this.prisma.service.findMany({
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
    return this.prisma.service.count({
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

  listPublic(input: { page: number; pageSize: number }) {
    const skip = (input.page - 1) * input.pageSize;
    return this.prisma.service.findMany({
      where: { isActive: true },
      orderBy: { name: 'asc' },
      skip,
      take: input.pageSize,
      select: { id: true, name: true, slug: true, description: true, baseDurationMinutes: true },
    });
  }

  countPublic() {
    return this.prisma.service.count({ where: { isActive: true } });
  }

  findPublicBySlug(slug: string) {
    return this.prisma.service.findFirst({
      where: { slug, isActive: true },
      select: { id: true, name: true, slug: true, description: true, baseDurationMinutes: true },
    });
  }

  findById(id: string) {
    return this.prisma.service.findUnique({ where: { id } });
  }

  findBySlug(slug: string) {
    return this.prisma.service.findUnique({ where: { slug } });
  }

  create(data: {
    name: string;
    slug: string;
    description?: string;
    baseDurationMinutes?: number;
  }) {
    return this.prisma.service.create({ data });
  }

  update(
    id: string,
    data: Partial<{
      name: string;
      slug: string;
      description: string | null;
      baseDurationMinutes: number | null;
      isActive: boolean;
    }>,
  ) {
    return this.prisma.service.update({ where: { id }, data });
  }
}
