import { NextFunction, Request, Response } from 'express';
import { AppError } from '../errors';
import logger from '../logger';

export const errorHandler = (err: unknown, req: Request, res: Response, _next: NextFunction) => {
  const scopedLogger = res.locals.logger ?? logger;

  if (err instanceof AppError) {
    scopedLogger.error({ err, requestId: req.requestId }, 'Handled AppError');
    return res.status(err.statusCode).json({
      error: {
        code: err.code,
        message: err.message,
        details: err.details ?? null
      },
      requestId: req.requestId
    });
  }

  scopedLogger.error({ err, requestId: req.requestId }, 'Unhandled error');
  return res.status(500).json({
    error: {
      code: 'INTERNAL_SERVER_ERROR',
      message: 'An unexpected error occurred'
    },
    requestId: req.requestId
  });
};

export default errorHandler;
