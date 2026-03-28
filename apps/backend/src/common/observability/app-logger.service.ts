import { ConsoleLogger, Injectable } from '@nestjs/common';
import { getCorrelationId } from './correlation-id.storage';

type LogLevel = 'log' | 'error' | 'warn' | 'debug' | 'verbose';

@Injectable()
export class AppLogger extends ConsoleLogger {
  private write(level: LogLevel, message: unknown, meta?: Record<string, unknown>) {
    const correlationId = getCorrelationId();
    const payload = {
      level,
      message,
      correlationId: correlationId ?? null,
      context: this.context ?? null,
      ...(meta ?? {}),
      ts: new Date().toISOString(),
    };

    const line = JSON.stringify(payload);
    switch (level) {
      case 'error':
        // eslint-disable-next-line no-console
        console.error(line);
        return;
      case 'warn':
        // eslint-disable-next-line no-console
        console.warn(line);
        return;
      default:
        // eslint-disable-next-line no-console
        console.log(line);
        return;
    }
  }

  override log(message: unknown, context?: string) {
    if (context) this.setContext(context);
    this.write('log', message);
  }

  override error(message: unknown, stackOrContext?: string, context?: string) {
    if (context) this.setContext(context);
    this.write('error', message, { stack: stackOrContext });
  }

  override warn(message: unknown, context?: string) {
    if (context) this.setContext(context);
    this.write('warn', message);
  }

  override debug(message: unknown, context?: string) {
    if (context) this.setContext(context);
    this.write('debug', message);
  }

  override verbose(message: unknown, context?: string) {
    if (context) this.setContext(context);
    this.write('verbose', message);
  }
}

