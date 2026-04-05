import type { AppLogger } from '../logger';

declare global {
  namespace Express {
    interface Request {
      requestId?: string;
    }

    interface Locals {
      requestId?: string;
      logger?: AppLogger;
    }
  }
}

export {};
