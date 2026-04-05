import { randomUUID } from 'node:crypto';
import { NextFunction, Request, Response } from 'express';
import { withRequestId } from '../logger';

const HEADER_NAME = 'x-request-id';

export const requestIdMiddleware = (req: Request, res: Response, next: NextFunction): void => {
  const incomingId = req.header(HEADER_NAME);
  const requestId = incomingId?.trim() || randomUUID();

  const startTime = Date.now();

  req.requestId = requestId;
  res.locals.requestId = requestId;
  res.locals.logger = withRequestId(requestId);

  res.setHeader(HEADER_NAME, requestId);

  res.locals.logger?.debug({ method: req.method, path: req.path }, 'Incoming request');

  res.on('finish', () => {
    res.locals.logger?.debug(
      {
        method: req.method,
        path: req.path,
        statusCode: res.statusCode,
        durationMs: Date.now() - startTime
      },
      'Request completed'
    );
  });

  next();
};

export default requestIdMiddleware;
