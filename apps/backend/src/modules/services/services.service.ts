import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { slugify } from '../../common/utils/slug';
import { ServicesRepository } from './repository/services.repository';

@Injectable()
export class ServicesService {
  constructor(private readonly repo: ServicesRepository) {}

  async listPublic(input: { page: number; pageSize: number }) {
    const [items, total] = await Promise.all([
      this.repo.listPublic(input),
      this.repo.countPublic(),
    ]);
    return { items, total, page: input.page, pageSize: input.pageSize };
  }

  async getPublicBySlug(slug: string) {
    const service = await this.repo.findPublicBySlug(slug);
    if (!service) throw new NotFoundException('Service not found');
    return service;
  }

  async listAdmin(input: { page: number; pageSize: number; q?: string; isActive?: boolean }) {
    const [items, total] = await Promise.all([
      this.repo.listAdmin(input),
      this.repo.countAdmin({ q: input.q, isActive: input.isActive }),
    ]);
    return { items, total, page: input.page, pageSize: input.pageSize };
  }

  async getAdminById(id: string) {
    const service = await this.repo.findById(id);
    if (!service) throw new NotFoundException('Service not found');
    return service;
  }

  async create(input: {
    name: string;
    slug?: string;
    description?: string;
    baseDurationMinutes?: number;
  }) {
    const slug = (input.slug ?? slugify(input.name)).trim();
    if (!slug) throw new BadRequestException('Invalid slug');

    const existing = await this.repo.findBySlug(slug);
    if (existing) throw new BadRequestException('Slug already exists');

    return this.repo.create({
      name: input.name,
      slug,
      description: input.description,
      baseDurationMinutes: input.baseDurationMinutes,
    });
  }

  async update(
    id: string,
    input: {
      name?: string;
      slug?: string;
      description?: string;
      baseDurationMinutes?: number;
      isActive?: boolean;
    },
  ) {
    const existing = await this.repo.findById(id);
    if (!existing) throw new NotFoundException('Service not found');

    const slug = input.slug ? slugify(input.slug) : undefined;
    if (slug && slug !== existing.slug) {
      const taken = await this.repo.findBySlug(slug);
      if (taken) throw new BadRequestException('Slug already exists');
    }

    return this.repo.update(id, {
      name: input.name,
      slug,
      description: input.description ?? undefined,
      baseDurationMinutes: input.baseDurationMinutes ?? undefined,
      isActive: input.isActive,
    });
  }
}
