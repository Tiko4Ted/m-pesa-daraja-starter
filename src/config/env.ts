import dotenv from 'dotenv';

dotenv.config();

const parseNumber = (value: string | undefined, fallback: number): number => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
};

const LOG_LEVELS = [
  'fatal',
  'error',
  'warn',
  'info',
  'debug',
  'trace',
  'silent'
] as const;

export type LogLevel = (typeof LOG_LEVELS)[number];

const normalizeLogLevel = (value: string | undefined, fallback: LogLevel): LogLevel => {
  if (value && LOG_LEVELS.includes(value.toLowerCase() as LogLevel)) {
    return value.toLowerCase() as LogLevel;
  }
  return fallback;
};

const nodeEnv = process.env.NODE_ENV ?? 'development';

const env = {
  nodeEnv,
  port: parseNumber(process.env.PORT, 3000),
  logLevel: normalizeLogLevel(
    process.env.LOG_LEVEL,
    nodeEnv === 'production' ? 'info' : 'debug'
  ),
  mpesa: {
    environment: process.env.MPESA_ENV ?? 'sandbox',
    consumerKey: process.env.MPESA_CONSUMER_KEY ?? '',
    consumerSecret: process.env.MPESA_CONSUMER_SECRET ?? '',
    shortcode: process.env.MPESA_SHORTCODE ?? '',
    passkey: process.env.MPESA_PASSKEY ?? '',
    callbackUrl: process.env.MPESA_CALLBACK_URL ?? ''
  }
} as const;

export type EnvConfig = typeof env;
export default env;
