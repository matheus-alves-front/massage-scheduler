import { Module } from '@nestjs/common';
import { AuditModule } from '../audit/audit.module';
import { ClientReviewsController } from './controllers/client-reviews.controller';
import { PublicReviewsController } from './controllers/public-reviews.controller';
import { ReviewsService } from './reviews.service';

@Module({
  imports: [AuditModule],
  controllers: [ClientReviewsController, PublicReviewsController],
  providers: [ReviewsService],
  exports: [ReviewsService],
})
export class ReviewsModule {}
