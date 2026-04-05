export const MPESA_BASE_URLS = {
  sandbox: 'https://sandbox.safaricom.co.ke',
  production: 'https://api.safaricom.co.ke'
} as const;

export type MpesaEnvironment = keyof typeof MPESA_BASE_URLS;

export const resolveMpesaBaseUrl = (environment?: string): string => {
  if (environment?.toLowerCase() === 'production') {
    return MPESA_BASE_URLS.production;
  }
  return MPESA_BASE_URLS.sandbox;
};

const pad = (value: number): string => value.toString().padStart(2, '0');

export const buildMpesaTimestamp = (date: Date = new Date()): string => {
  const year = date.getFullYear();
  const month = pad(date.getMonth() + 1);
  const day = pad(date.getDate());
  const hours = pad(date.getHours());
  const minutes = pad(date.getMinutes());
  const seconds = pad(date.getSeconds());
  return `${year}${month}${day}${hours}${minutes}${seconds}`;
};
