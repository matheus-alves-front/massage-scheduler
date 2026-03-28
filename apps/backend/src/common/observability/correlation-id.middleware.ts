import { Injectable, type NestMiddleware } from '@nestjs/common';
import type { NextFunction, Request, Response } from 'express';
import { randomUUID } from 'node:crypto';
import { correlationStorage } from './correlation-id.storage';

@Injectable()
export class CorrelationIdMiddleware implements NestMiddleware {
  use(req: Request, res: Response, next: NextFunction) {
    const fromHeader =
      typeof req.headers['x-correlation-id'] === 'string'
        ? req.headers['x-correlation-id']
        : undefined;

    const correlationId = fromHeader?.trim() ? fromHeader.trim() : randomUUID();
    res.setHeader('x-correlation-id', correlationId);

    correlationStorage.run({ correlationId }, () => next());
  }
}

