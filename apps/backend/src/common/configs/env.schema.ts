import { z } from 'zod';

export const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(3000),

  DATABASE_URL: z.string().min(1),

  JWT_SECRET: z.string().min(1).default('dev-jwt-secret'),
  JWT_EXPIRES_IN: z.string().min(1).default('7d'),

  AUTH_COOKIE_NAME: z.string().min(1).default('access_token'),
  AUTH_COOKIE_SECURE: z.coerce.boolean().default(false),
  AUTH_COOKIE_DOMAIN: z.string().optional(),

  DEFAULT_TIMEZONE: z.string().min(1).default('America/Sao_Paulo'),
  SERVICE_DEFAULT_DURATION_MINUTES: z.coerce.number().int().positive().default(60),
  BOOKING_SLOT_INTERVAL_MINUTES: z.coerce.number().int().positive().default(15),
  BOOKING_BUFFER_MINUTES: z.coerce.number().int().nonnegative().default(10),

  CANCEL_WINDOW_HOURS: z.coerce.number().int().nonnegative().default(24),
  RESCHEDULE_WINDOW_HOURS: z.coerce.number().int().nonnegative().default(24),
  NO_SHOW_TOLERANCE_MINUTES: z.coerce.number().int().nonnegative().default(10),

  CLIENT_TOKEN_EXPIRES_IN: z.string().min(1).default('7d'),
  CLIENT_PORTAL_URL: z.string().min(1).default('http://localhost:3000/meus-agendamentos'),

  SMTP_HOST: z.string().min(1).default('localhost'),
  SMTP_PORT: z.coerce.number().int().positive().default(1025),
  SMTP_USER: z.string().optional(),
  SMTP_PASS: z.string().optional(),
  SMTP_FROM: z.string().min(1).default('no-reply@localhost'),

  PUBLIC_WHATSAPP_NUMBER: z.string().default(''),

  PAYMENTS_PROVIDER: z.enum(['mock', 'stripe']).default('mock'),
  STRIPE_SECRET_KEY: z.string().optional(),
  STRIPE_WEBHOOK_SECRET: z.string().optional(),

  RATE_LIMIT_TTL_SECONDS: z.coerce.number().int().positive().default(60),
  RATE_LIMIT_LIMIT: z.coerce.number().int().positive().default(1000),

  ADMIN_BOOTSTRAP_ENABLED: z.coerce.boolean().default(false),
  ADMIN_BOOTSTRAP_ALLOW_MULTI: z.coerce.boolean().default(false),
  ADMIN_BOOTSTRAP_TOKEN: z.string().optional(),
});

export type Env = z.infer<typeof envSchema>;

export function validateEnv(rawEnv: Record<string, unknown>): Env {
  return envSchema.parse(rawEnv);
}
