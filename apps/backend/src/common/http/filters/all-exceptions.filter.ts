import {
  Catch,
  type ArgumentsHost,
  type ExceptionFilter,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import type { Request, Response } from 'express';
import { getCorrelationId } from '../../observability/correlation-id.storage';

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const res = ctx.getResponse<Response>();
    const req = ctx.getRequest<Request>();

    const correlationId = getCorrelationId();
    const now = new Date().toISOString();

    if (exception instanceof HttpException) {
      const status = exception.getStatus();
      const response = exception.getResponse();

      return res.status(status).json({
        code: 'HTTP_ERROR',
        message: typeof response === 'string' ? response : exception.message,
        details: typeof response === 'object' ? response : undefined,
        path: req.url,
        correlationId,
        timestamp: now,
      });
    }

    if (exception instanceof Prisma.PrismaClientKnownRequestError) {
      const status =
        exception.code === 'P2002'
          ? HttpStatus.CONFLICT
          : exception.code === 'P2003'
            ? HttpStatus.BAD_REQUEST
            : exception.code === 'P2025'
              ? HttpStatus.NOT_FOUND
              : HttpStatus.BAD_REQUEST;

      return res.status(status).json({
        code: 'DB_ERROR',
        message: 'Database error',
        details:
          process.env.NODE_ENV === 'production'
            ? { prismaCode: exception.code }
            : { prismaCode: exception.code, meta: exception.meta },
        path: req.url,
        correlationId,
        timestamp: now,
      });
    }

    // eslint-disable-next-line no-console
    console.error('[UnhandledException]', { correlationId, path: req.url, exception });

    return res.status(HttpStatus.INTERNAL_SERVER_ERROR).json({
      code: 'INTERNAL_SERVER_ERROR',
      message:
        process.env.NODE_ENV === 'production'
          ? 'Unexpected error'
          : exception instanceof Error
            ? exception.message
            : 'Unexpected error',
      details:
        process.env.NODE_ENV === 'production'
          ? undefined
          : exception instanceof Error
            ? { name: exception.name, stack: exception.stack }
            : undefined,
      path: req.url,
      correlationId,
      timestamp: now,
    });
  }
}
