import { ConflictException, ForbiddenException, Injectable, NotFoundException, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as bcrypt from 'bcryptjs';
import { timingSafeEqual } from 'node:crypto';
import type { Env } from '../../common/configs/env.schema';
import { PrismaService } from '../../common/prisma/prisma.service';

@Injectable()
export class BootstrapService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService<Env, true>,
  ) {}

  private ensureEnabledOrThrow() {
    const enabled = this.config.get('ADMIN_BOOTSTRAP_ENABLED');
    if (!enabled) throw new NotFoundException();
  }

  private ensureTokenOrThrow(provided: string | undefined) {
    const expected = this.config.get('ADMIN_BOOTSTRAP_TOKEN');
    if (!expected) throw new ForbiddenException('ADMIN_BOOTSTRAP_TOKEN is not configured');
    if (!provided) throw new UnauthorizedException('Missing bootstrap token');

    const expectedBuf = Buffer.from(expected, 'utf8');
    const providedBuf = Buffer.from(provided, 'utf8');
    const ok =
      expectedBuf.length === providedBuf.length && timingSafeEqual(expectedBuf, providedBuf);
    if (!ok) throw new UnauthorizedException('Invalid bootstrap token');
  }

  async createAdmin(input: { token?: string; name: string; email: string; password: string }) {
    this.ensureEnabledOrThrow();
    this.ensureTokenOrThrow(input.token);

    const allowMulti = this.config.get('ADMIN_BOOTSTRAP_ALLOW_MULTI');
    if (!allowMulti) {
      const admins = await this.prisma.user.count({ where: { role: 'ADMIN' } });
      if (admins > 0) {
        throw new ForbiddenException(
          'Bootstrap is disabled after first admin. Set ADMIN_BOOTSTRAP_ALLOW_MULTI=true to allow more.',
        );
      }
    }

    const passwordHash = await bcrypt.hash(input.password, 10);

    try {
      const user = await this.prisma.user.create({
        data: {
          name: input.name.trim(),
          email: input.email.trim().toLowerCase(),
          passwordHash,
          role: 'ADMIN',
        },
        select: { id: true, name: true, email: true, role: true, createdAt: true },
      });
      return user;
    } catch {
      throw new ConflictException('User already exists (email/phone already in use)');
    }
  }
}

