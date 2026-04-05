import { describe, expect, beforeEach, afterEach, vi } from 'vitest';
import { AuthService } from '../authService';
import { AuthError, MpesaError } from '../../errors';
import type { AppLogger } from '../../logger';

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

describe('AuthService', () => {
  beforeEach(() => {
    fetchMock.mockReset();
    globalThis.fetch = fetchMock as unknown as typeof fetch;
    mockEnv.mpesa.consumerKey = 'test-key';
    mockEnv.mpesa.consumerSecret = 'test-secret';
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  it('fetches and caches tokens until expiry', async () => {
    fetchMock.mockResolvedValue(
      createResponse({ access_token: 'token-123', expires_in: '3600' })
    );
    const service = new AuthService(createLogger());

    const first = await service.getAccessToken();
    const second = await service.getAccessToken();

    expect(first).toBe('token-123');
    expect(second).toBe('token-123');
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('throws AuthError when credentials missing', async () => {
    mockEnv.mpesa.consumerKey = '';

    const service = new AuthService(createLogger());

    await expect(service.getAccessToken()).rejects.toBeInstanceOf(AuthError);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('wraps network failures in MpesaError', async () => {
    fetchMock.mockRejectedValue(new Error('offline'));

    const service = new AuthService(createLogger());

    await expect(service.getAccessToken(true)).rejects.toBeInstanceOf(MpesaError);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('throws MpesaError when API omits access_token', async () => {
    fetchMock.mockResolvedValue(
      createResponse({ something: 'missing' })
    );

    const service = new AuthService(createLogger());

    await expect(service.getAccessToken(true)).rejects.toBeInstanceOf(MpesaError);
  });
});
