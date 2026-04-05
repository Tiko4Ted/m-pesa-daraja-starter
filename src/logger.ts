import pino, { Logger, LoggerOptions } from 'pino';
import env from './config/env';

export type AppLogger = Logger;
export interface LoggerBindings {
  requestId?: string;
  [key: string]: unknown;
}

const options: LoggerOptions = {
  level: env.logLevel,
  base: {
    service: 'm-pesa-daraja-starter',
    environment: env.nodeEnv
  },
  timestamp: pino.stdTimeFunctions.isoTime
};

const logger = pino(options);

export const getLogger = (bindings?: LoggerBindings): AppLogger => {
  if (!bindings || Object.keys(bindings).length === 0) {
    return logger;
  }
  return logger.child(bindings);
};

export const withRequestId = (requestId: string): AppLogger =>
  logger.child({ requestId });

export default logger;
