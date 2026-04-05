export interface AppErrorOptions {
  statusCode?: number;
  details?: Record<string, unknown>;
  cause?: unknown;
}

export type KnownErrorCode = 'AUTH_ERROR' | 'MPESA_ERROR' | 'VALIDATION_ERROR';

export class AppError extends Error {
  public readonly code: string;
  public readonly statusCode: number;
  public readonly details: Record<string, unknown> | undefined;
  public readonly isOperational: boolean;

  constructor(code: string, message: string, options: AppErrorOptions = {}) {
    super(message, options.cause ? { cause: options.cause } : undefined);
    this.name = new.target.name;
    this.code = code;
    this.statusCode = options.statusCode ?? 500;
    this.details = options.details;
    this.isOperational = true;
    Error.captureStackTrace?.(this, new.target);
  }
}

const withStatus = (options: AppErrorOptions | undefined, statusCode: number): AppErrorOptions => ({
  ...options,
  statusCode: options?.statusCode ?? statusCode
});

export class AuthError extends AppError {
  constructor(message = 'Failed to authenticate with Safaricom Daraja', options?: AppErrorOptions) {
    super('AUTH_ERROR', message, withStatus(options, 401));
  }
}

export class MpesaError extends AppError {
  constructor(message = 'Safaricom Daraja request failed', options?: AppErrorOptions) {
    super('MPESA_ERROR', message, withStatus(options, 502));
  }
}

export class ValidationError extends AppError {
  constructor(message = 'Validation failed for the provided payload', options?: AppErrorOptions) {
    super('VALIDATION_ERROR', message, withStatus(options, 400));
  }
}

export type AppErrors = AuthError | MpesaError | ValidationError;
