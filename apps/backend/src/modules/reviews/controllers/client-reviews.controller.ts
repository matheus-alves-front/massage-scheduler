import { Body, Controller, Post, Req, UseGuards } from '@nestjs/common';
import type { Request } from 'express';
import { ClientJwtAuthGuard } from '../../../common/auth/client-jwt-auth.guard';
import type { ClientJwtPayload } from '../../../common/auth/client-jwt.strategy';
import { CreateReviewDto } from '../dtos/create-review.dto';
import { ReviewsService } from '../reviews.service';

type ClientRequest = Request & { user?: ClientJwtPayload };

@UseGuards(ClientJwtAuthGuard)
@Controller('client/reviews')
export class ClientReviewsController {
  constructor(private readonly reviews: ReviewsService) {}

  @Post()
  create(@Req() req: ClientRequest, @Body() dto: CreateReviewDto) {
    return this.reviews.create({ email: req.user?.email, phone: req.user?.phone }, dto);
  }
}

