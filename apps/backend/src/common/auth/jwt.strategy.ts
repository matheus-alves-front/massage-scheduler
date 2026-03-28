import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import type { Env } from '../configs/env.schema';
import type { Role } from './roles';

type JwtPayload = { sub: string; role: Role };

function cookieExtractor(cookieName: string) {
  return (req: { cookies?: Record<string, unknown> } | undefined) => {
    const cookieValue = req?.cookies?.[cookieName];
    return typeof cookieValue === 'string' ? cookieValue : null;
  };
}

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(config: ConfigService<Env, true>) {
    const cookieName = config.get('AUTH_COOKIE_NAME');
    super({
      jwtFromRequest: ExtractJwt.fromExtractors([
        cookieExtractor(cookieName),
        ExtractJwt.fromAuthHeaderAsBearerToken(),
      ]),
      ignoreExpiration: false,
      secretOrKey: config.get('JWT_SECRET'),
    });
  }

  validate(payload: JwtPayload) {
    return payload;
  }
}

