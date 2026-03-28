import { Controller, Get, Param, Query } from '@nestjs/common';
import { ProfessionalsService } from '../professionals.service';

@Controller('public/professionals')
export class PublicProfessionalsController {
  constructor(private readonly professionals: ProfessionalsService) {}

  @Get()
  list(
    @Query('page') pageRaw?: string,
    @Query('pageSize') pageSizeRaw?: string,
    @Query('serviceId') serviceId?: string,
    @Query('tag') tag?: string,
  ) {
    const page = pageRaw ? Number(pageRaw) : 1;
    const pageSize = pageSizeRaw ? Number(pageSizeRaw) : 20;
    return this.professionals.listPublic({
      page: Math.max(1, page),
      pageSize: Math.min(100, Math.max(1, pageSize)),
      serviceId,
      tag,
    });
  }

  @Get(':slug')
  get(@Param('slug') slug: string) {
    return this.professionals.getPublicBySlug(slug);
  }
}

