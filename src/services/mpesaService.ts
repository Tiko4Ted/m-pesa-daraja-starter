import { Buffer } from 'node:buffer';
import env from '../config/env';
import { MpesaError, ValidationError } from '../errors';
import logger, { AppLogger } from '../logger';
import authService, { AuthService } from './authService';
import { buildMpesaTimestamp, resolveMpesaBaseUrl } from '../utils/mpesa';

const TRANSACTION_TYPE = 'CustomerPayBillOnline';
const MIN_ACCOUNT_REF_LEN = 1;
const MAX_ACCOUNT_REF_LEN = 20;
const MAX_TRANSACTION_DESC_LEN = 200;

export interface StkPushInput {
  phoneNumber: string;
  amount: number;
  accountReference: string;
  transactionDesc?: string;
  callbackUrl?: string;
}

interface StkPushPayload {
  BusinessShortCode: string;
  Password: string;
  Timestamp: string;
  TransactionType: string;
  Amount: number;
  PartyA: string;
  PartyB: string;
  PhoneNumber: string;
  CallBackURL: string;
  AccountReference: string;
  TransactionDesc: string;
}

export interface StkPushResponse {
  MerchantRequestID: string;
  CheckoutRequestID: string;
  ResponseCode: string;
  ResponseDescription: string;
  CustomerMessage: string;
}

const normalizePhoneNumber = (raw: string): string => {
  const digits = raw.replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('254')) {
    return digits;
  }
  if (digits.length === 10 && digits.startsWith('0')) {
    return `254${digits.slice(1)}`;
  }
  if (digits.length === 9) {
    return `254${digits}`;
  }
  throw new ValidationError('Phone number must be a valid MSISDN (e.g. 2547XXXXXXXX)', {
    details: { value: raw }
  });
};

const normalizeAmount = (amount: number): number => {
  if (!Number.isFinite(amount) || amount <= 0) {
    throw new ValidationError('Amount must be a positive number', {
      details: { amount }
    });
  }
  return Math.round(amount);
};

const normalizeAccountReference = (value: string): string => {
  const trimmed = value?.trim();
  if (!trimmed || trimmed.length < MIN_ACCOUNT_REF_LEN || trimmed.length > MAX_ACCOUNT_REF_LEN) {
    throw new ValidationError('Account reference must be between 1 and 20 characters', {
      details: { value }
    });
  }
  return trimmed;
};

const normalizeDesc = (value?: string): string => {
  if (!value) {
    return 'STK Push';
  }
  const trimmed = value.trim();
  if (!trimmed) {
    return 'STK Push';
  }
  return trimmed.slice(0, MAX_TRANSACTION_DESC_LEN);
};

const ensureConfig = () => {
  if (!env.mpesa.shortcode || !env.mpesa.passkey || !env.mpesa.callbackUrl) {
    throw new ValidationError('Missing M-Pesa STK configuration values', {
      details: {
        hasShortcode: Boolean(env.mpesa.shortcode),
        hasPasskey: Boolean(env.mpesa.passkey),
        hasCallbackUrl: Boolean(env.mpesa.callbackUrl)
      }
    });
  }
};

const buildPassword = (shortcode: string, passkey: string, timestamp: string): string =>
  Buffer.from(`${shortcode}${passkey}${timestamp}`).toString('base64');

export class MpesaService {
  private log: AppLogger;

  constructor(private readonly auth: AuthService = authService, baseLogger: AppLogger = logger) {
    this.log = baseLogger.child({ service: 'MpesaService' });
  }

  async initiateStkPush(input: StkPushInput): Promise<StkPushResponse> {
    ensureConfig();

    const normalized = {
      amount: normalizeAmount(input.amount),
      accountReference: normalizeAccountReference(input.accountReference),
      phoneNumber: normalizePhoneNumber(input.phoneNumber),
      transactionDesc: normalizeDesc(input.transactionDesc),
      callbackUrl: input.callbackUrl?.trim() || env.mpesa.callbackUrl
    } as const;

    const timestamp = buildMpesaTimestamp();
    const password = buildPassword(env.mpesa.shortcode, env.mpesa.passkey, timestamp);

    const payload: StkPushPayload = {
      BusinessShortCode: env.mpesa.shortcode,
      Password: password,
      Timestamp: timestamp,
      TransactionType: TRANSACTION_TYPE,
      Amount: normalized.amount,
      PartyA: normalized.phoneNumber,
      PartyB: env.mpesa.shortcode,
      PhoneNumber: normalized.phoneNumber,
      CallBackURL: normalized.callbackUrl,
      AccountReference: normalized.accountReference,
      TransactionDesc: normalized.transactionDesc
    };

    const token = await this.auth.getAccessToken();
    const baseUrl = resolveMpesaBaseUrl(env.mpesa.environment);
    const url = `${baseUrl}/mpesa/stkpush/v1/processrequest`;

    this.log.info({ msisdn: payload.PhoneNumber, amount: payload.Amount }, 'Initiating STK push');

    let response: Response;
    try {
      response = await fetch(url, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(payload)
      });
    } catch (error) {
      this.log.error({ err: error }, 'Network error during STK push');
      throw new MpesaError('Network error during Safaricom STK push request', {
        cause: error
      });
    }

    const bodyText = await response.text();
    let data: StkPushResponse | Record<string, unknown> | null = null;
    try {
      data = bodyText ? (JSON.parse(bodyText) as StkPushResponse) : null;
    } catch (error) {
      this.log.warn({ err: error, bodyText }, 'Failed to parse STK push response body');
    }

    if (!response.ok) {
      this.log.error({ status: response.status, body: data ?? bodyText }, 'STK push HTTP error');
      throw new MpesaError('Safaricom STK push HTTP error', {
        statusCode: response.status,
        details: { body: data ?? bodyText }
      });
    }

    if (!data || typeof (data as StkPushResponse).ResponseCode !== 'string') {
      this.log.error({ body: data }, 'STK push response missing ResponseCode');
      throw new MpesaError('Safaricom STK push response malformed', {
        details: { body: data }
      });
    }

    const responseData = data as StkPushResponse;
    if (responseData.ResponseCode !== '0') {
      this.log.warn(responseData, 'STK push rejected by Safaricom');
      throw new MpesaError('Safaricom STK push rejected', {
        statusCode: response.status,
        details: { response: responseData }
      });
    }

    this.log.info(
      {
        merchantRequestId: responseData.MerchantRequestID,
        checkoutRequestId: responseData.CheckoutRequestID
      },
      'STK push accepted'
    );

    return responseData;
  }
}

const mpesaService = new MpesaService();
export default mpesaService;
