import { Buffer } from 'node:buffer';
import env from '../config/env';
import { AuthError, MpesaError } from '../errors';
import logger, { AppLogger } from '../logger';
import { resolveMpesaBaseUrl } from '../utils/mpesa';

const TOKEN_SAFETY_BUFFER_MS = 60_000; // 1 minute padding

type CachedToken = {
  token: string;
  expiresAt: number;
};

type TokenResponse = {
  access_token: string;
  expires_in: string | number;
};

const parseExpiry = (expiresIn: string | number | undefined): number => {
  const expiresInMs = Number(expiresIn) * 1000;
  if (!Number.isFinite(expiresInMs) || expiresInMs <= 0) {
    return Date.now() + 5 * 60 * 1000; // fallback 5 minutes
  }
  return Date.now() + Math.max(expiresInMs - TOKEN_SAFETY_BUFFER_MS, 30 * 1000);
};

export class AuthService {
  private cache: CachedToken | null = null;
  private log: AppLogger;

  constructor(private readonly baseLogger: AppLogger = logger) {
    this.log = baseLogger.child({ service: 'AuthService' });
  }

  async getAccessToken(forceRefresh = false): Promise<string> {
    if (!forceRefresh && this.isCacheValid()) {
      this.log.debug({ expiresAt: this.cache?.expiresAt }, 'Using cached Daraja token');
      return this.cache!.token;
    }

    await this.fetchAndCacheToken();
    return this.cache!.token;
  }

  private isCacheValid(): boolean {
    if (!this.cache) {
      return false;
    }
    return Date.now() < this.cache.expiresAt;
  }

  private async fetchAndCacheToken(): Promise<void> {
    if (!env.mpesa.consumerKey || !env.mpesa.consumerSecret) {
      throw new AuthError('Missing M-Pesa consumer credentials', {
        details: {
          hasConsumerKey: Boolean(env.mpesa.consumerKey),
          hasConsumerSecret: Boolean(env.mpesa.consumerSecret)
        }
      });
    }

    const baseUrl = resolveMpesaBaseUrl(env.mpesa.environment);
    const url = `${baseUrl}/oauth/v1/generate?grant_type=client_credentials`;
    const credentials = Buffer.from(
      `${env.mpesa.consumerKey}:${env.mpesa.consumerSecret}`
    ).toString('base64');

    this.log.info({ url, environment: env.mpesa.environment }, 'Requesting new Daraja token');

    let response: Response;
    try {
      response = await fetch(url, {
        method: 'GET',
        headers: {
          Authorization: `Basic ${credentials}`
        }
      });
    } catch (error) {
      this.log.error({ err: error }, 'Network error while fetching token');
      throw new MpesaError('Network error while reaching Safaricom OAuth endpoint', {
        cause: error
      });
    }

    const bodyText = await response.text();
    let data: TokenResponse | null = null;
    try {
      data = bodyText ? (JSON.parse(bodyText) as TokenResponse) : null;
    } catch (error) {
      this.log.warn({ err: error }, 'Failed to parse OAuth response body');
    }

    if (!response.ok) {
      const errorDetails = {
        status: response.status,
        body: data ?? bodyText
      };
      if (response.status === 400 || response.status === 401) {
        this.log.warn(errorDetails, 'Daraja rejected credentials');
        throw new AuthError('Invalid Safaricom credentials', {
          statusCode: response.status,
          details: errorDetails
        });
      }

      this.log.error(errorDetails, 'Daraja OAuth endpoint returned error');
      throw new MpesaError('Safaricom OAuth request failed', {
        statusCode: response.status,
        details: errorDetails
      });
    }

    if (!data?.access_token) {
      this.log.error({ body: data }, 'Daraja OAuth response missing access_token');
      throw new MpesaError('Safaricom OAuth response missing access_token', {
        details: { body: data }
      });
    }

    const expiresAt = parseExpiry(data.expires_in);
    this.cache = {
      token: data.access_token,
      expiresAt
    };
    this.log.info({ expiresAt }, 'Cached new Daraja token');
  }
}

const authService = new AuthService();
export default authService;
