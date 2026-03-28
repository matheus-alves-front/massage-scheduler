import { Controller, Get, Param } from '@nestjs/common';
import { ProfessionalServicesService } from '../professional-services.service';

@Controller('public/professionals')
export class PublicProfessionalServicesController {
  constructor(private readonly professionalServices: ProfessionalServicesService) {}

  @Get(':slug/services')
  list(@Param('slug') slug: string) {
    return this.professionalServices.listPublicByProfessionalSlug(slug);
  }
}

