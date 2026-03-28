import { Module } from '@nestjs/common';
import { PublicPoliciesController } from './public-policies.controller';

@Module({
  controllers: [PublicPoliciesController],
})
export class PoliciesModule {}

