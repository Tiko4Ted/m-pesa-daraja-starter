import { describe, expect, beforeEach, vi } from 'vitest';
import { MpesaService } from '../mpesaService';
import { ValidationError, MpesaError } from '../../errors';
import type { AppLogger } from '../../logger';
import type { AuthService } from '../authService';

const mockEnv = vi.hoisted(() => ({
  nodeEnv: 'test',
  port: 3000,
  logLevel: 'debug',
  mpesa: {
    environment: 'sandbox',
    consumerKey: 'test-key',
    consumerSecret: 'test-secret',
    shortcode: '600000',
    passkey: 'passkey',
    callbackUrl: 'https://example.com/callback'
  }
}));

vi.mock('../../config/env', () => ({
  default: mockEnv
}));

const createLogger = (): AppLogger => {
  const base: any = {
    child: vi.fn(() => base),
    info: vi.fn(),
    debug: vi.fn(),
    warn: vi.fn(),
    error: vi.fn()
  };
  return base as AppLogger;
};

const createResponse = (body: Record<string, unknown>, overrides: Partial<Response> = {}): Response =>
  ({
    ok: true,
    status: 200,
    text: vi.fn().mockResolvedValue(JSON.stringify(body)),
    ...overrides
  } as unknown as Response);

const fetchMock = vi.fn();

describe('MpesaService', () => {
  let authMock: { getAccessToken: ReturnType<typeof vi.fn> } & Partial<AuthService>;
  let service: MpesaService;

  beforeEach(() => {
    fetchMock.mockReset();
    globalThis.fetch = fetchMock as unknown as typeof fetch;
    authMock = {
      getAccessToken: vi.fn().mockResolvedValue('access-token')
    } as Partial<AuthService> & { getAccessToken: ReturnType<typeof vi.fn> };
    service = new MpesaService(authMock as unknown as AuthService, createLogger());
  });

  it('validates MSISDN before hitting network', async () => {
    await expect(
      service.initiateStkPush({
        phoneNumber: '12345',
        amount: 10,
        accountReference: 'INV-1'
      })
    ).rejects.toBeInstanceOf(ValidationError);

    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('sends STK push payload to Safaricom and returns response', async () => {
    const responseBody = {
      MerchantRequestID: 'merchant-1',
      CheckoutRequestID: 'checkout-1',
      ResponseCode: '0',
      ResponseDescription: 'Success',
      CustomerMessage: 'Request accepted'
    };
    fetchMock.mockResolvedValue(createResponse(responseBody));

    const result = await service.initiateStkPush({
      phoneNumber: '0712345678',
      amount: 100,
      accountReference: 'INV-2',
      transactionDesc: 'Order #2'
    });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const call = fetchMock.mock.calls[0];
    expect(call).toBeDefined();
    const init = call?.[1] as RequestInit | undefined;
    expect(init?.method).toBe('POST');
    expect(result).toMatchObject(responseBody);
  });

  it('throws MpesaError when Safaricom rejects STK push', async () => {
    const errorResponse = {
      MerchantRequestID: 'merchant-1',
      CheckoutRequestID: 'checkout-1',
      ResponseCode: '1',
      ResponseDescription: 'Rejected',
      CustomerMessage: 'Rejected'
    };
    fetchMock.mockResolvedValue(createResponse(errorResponse));

    await expect(
      service.initiateStkPush({
        phoneNumber: '0712345678',
        amount: 1,
        accountReference: 'INV-3'
      })
    ).rejects.toBeInstanceOf(MpesaError);
  });

  it('wraps HTTP errors from Safaricom', async () => {
    fetchMock.mockResolvedValue(
      createResponse(
        { errorCode: '500.001.1001' },
        { ok: false, status: 500 }
      )
    );

    await expect(
      service.initiateStkPush({
        phoneNumber: '0712345678',
        amount: 1,
        accountReference: 'INV-4'
      })
    ).rejects.toBeInstanceOf(MpesaError);
  });
});
