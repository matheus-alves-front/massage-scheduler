import { Controller, Get, Param, Query } from '@nestjs/common';
import { ServicesService } from '../services.service';

@Controller('public/services')
export class PublicServicesController {
  constructor(private readonly services: ServicesService) {}

  @Get()
  list(@Query('page') pageRaw?: string, @Query('pageSize') pageSizeRaw?: string) {
    const page = pageRaw ? Number(pageRaw) : 1;
    const pageSize = pageSizeRaw ? Number(pageSizeRaw) : 20;
    return this.services.listPublic({ page: Math.max(1, page), pageSize: Math.min(100, Math.max(1, pageSize)) });
  }

  @Get(':slug')
  get(@Param('slug') slug: string) {
    return this.services.getPublicBySlug(slug);
  }
}

