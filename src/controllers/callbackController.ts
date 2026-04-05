import { Request, Response, NextFunction } from 'express';
import logger from '../logger';
import { appendCallbackLog, readCallbackLogs } from '../storage/callbackStorage';

export const handleCallback = async (req: Request, res: Response, next: NextFunction) => {
  const scopedLogger = res.locals.logger ?? logger;
  try {
    const logInput =
      req.requestId != null
        ? { payload: req.body, requestId: req.requestId }
        : { payload: req.body };

    const entry = await appendCallbackLog(logInput);

    scopedLogger.info({ entryId: entry.id }, 'Persisted STK callback payload');

    res.json({
      ResultCode: 0,
      ResultDesc: 'Callback received successfully'
    });
  } catch (error) {
    scopedLogger.error({ err: error }, 'Callback handling failed');
    next(error);
  }
};

export const listCallbacks = async (_req: Request, res: Response, next: NextFunction) => {
  const scopedLogger = res.locals.logger ?? logger;
  try {
    const entries = await readCallbackLogs();
    scopedLogger.debug({ count: entries.length }, 'Loaded callback entries');
    res.json({ data: entries, count: entries.length });
  } catch (error) {
    scopedLogger.error({ err: error }, 'Failed to read callback entries');
    next(error);
  }
};

export default {
  handleCallback,
  listCallbacks
};
