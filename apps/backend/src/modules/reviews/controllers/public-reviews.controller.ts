import { Controller, Get, Param, Query } from '@nestjs/common';
import { ReviewsService } from '../reviews.service';

@Controller('public/professionals/:slug')
export class PublicReviewsController {
  constructor(private readonly reviews: ReviewsService) {}

  @Get('reviews')
  list(
    @Param('slug') slug: string,
    @Query('page') pageRaw?: string,
    @Query('pageSize') pageSizeRaw?: string,
  ) {
    const page = pageRaw ? Number(pageRaw) : 1;
    const pageSize = pageSizeRaw ? Number(pageSizeRaw) : 20;
    return this.reviews.listByProfessionalSlug(slug, { page: Math.max(1, page), pageSize: Math.min(100, Math.max(1, pageSize)) });
  }

  @Get('rating-summary')
  summary(@Param('slug') slug: string) {
    return this.reviews.ratingSummary(slug);
  }
}

