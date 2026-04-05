import { Request, Response, NextFunction } from 'express';
import mpesaService from '../services/mpesaService';
import logger from '../logger';

export const initiateStkPush = async (req: Request, res: Response, next: NextFunction) => {
  const scopedLogger = res.locals.logger ?? logger;
  try {
    const { phoneNumber, amount, accountReference, transactionDesc, callbackUrl } = req.body ?? {};

    const result = await mpesaService.initiateStkPush({
      phoneNumber,
      amount,
      accountReference,
      transactionDesc,
      callbackUrl
    });

    scopedLogger.info(
      {
        merchantRequestId: result.MerchantRequestID,
        checkoutRequestId: result.CheckoutRequestID
      },
      'STK push request accepted'
    );

    res.status(202).json({
      status: 'accepted',
      message: result.CustomerMessage,
      data: result,
      requestId: req.requestId
    });
  } catch (error) {
    scopedLogger.error({ err: error }, 'STK push request failed');
    next(error);
  }
};

export default {
  initiateStkPush
};
