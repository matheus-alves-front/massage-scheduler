import { Body, Controller, Get, Post, Req, Res, UseGuards } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Request, Response } from 'express';
import { JwtAuthGuard } from '../../../common/auth/jwt-auth.guard';
import type { Env } from '../../../common/configs/env.schema';
import { PrismaService } from '../../../common/prisma/prisma.service';
import { LoginDto } from '../dtos/login.dto';
import { AuthService } from '../services/auth.service';

@Controller('auth')
export class AuthController {
  constructor(
    private readonly auth: AuthService,
    private readonly prisma: PrismaService,
    private readonly config: ConfigService<Env, true>,
  ) {}

  @Post('login')
  async login(@Body() dto: LoginDto, @Res({ passthrough: true }) res: Response) {
    const { accessToken } = await this.auth.login(dto);

    res.cookie(this.config.get('AUTH_COOKIE_NAME'), accessToken, {
      httpOnly: true,
      secure: this.config.get('AUTH_COOKIE_SECURE'),
      sameSite: 'lax',
      domain: this.config.get('AUTH_COOKIE_DOMAIN'),
      path: '/',
    });

    return { accessToken };
  }

  @Post('logout')
  logout(@Res({ passthrough: true }) res: Response) {
    res.clearCookie(this.config.get('AUTH_COOKIE_NAME'), { path: '/' });
    return { ok: true };
  }

  @UseGuards(JwtAuthGuard)
  @Get('me')
  async me(@Req() req: Request & { user?: { sub?: string } }) {
    const userId = req.user?.sub;
    if (!userId) return null;

    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, name: true, email: true, phone: true, role: true, createdAt: true },
    });

    return user;
  }
}
