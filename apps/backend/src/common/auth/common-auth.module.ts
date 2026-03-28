import { Global, Module } from '@nestjs/common';
import { PassportModule } from '@nestjs/passport';
import { JwtStrategy } from './jwt.strategy';
import { JwtAuthGuard } from './jwt-auth.guard';
import { RolesGuard } from './roles.guard';
import { ClientJwtStrategy } from './client-jwt.strategy';
import { ClientJwtAuthGuard } from './client-jwt-auth.guard';

@Global()
@Module({
  imports: [PassportModule],
  providers: [JwtStrategy, ClientJwtStrategy, JwtAuthGuard, ClientJwtAuthGuard, RolesGuard],
  exports: [JwtAuthGuard, ClientJwtAuthGuard, RolesGuard],
})
export class CommonAuthModule {}
