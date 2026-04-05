import { promises as fs } from 'node:fs';
import path from 'node:path';
import { randomUUID } from 'node:crypto';

export interface CallbackLogEntry<TPayload = unknown> {
  id: string;
  requestId?: string;
  receivedAt: string;
  payload: TPayload;
}

const DATA_DIR = path.join(process.cwd(), 'data');
const CALLBACK_LOG_PATH = path.join(DATA_DIR, 'callbacks.json');

const ensureStorage = async () => {
  await fs.mkdir(DATA_DIR, { recursive: true });
  try {
    await fs.access(CALLBACK_LOG_PATH);
  } catch {
    await fs.writeFile(CALLBACK_LOG_PATH, '[]', 'utf8');
  }
};

export const readCallbackLogs = async <TPayload = unknown>(): Promise<CallbackLogEntry<TPayload>[]> => {
  await ensureStorage();
  const contents = await fs.readFile(CALLBACK_LOG_PATH, 'utf8');
  try {
    const data = JSON.parse(contents);
    if (Array.isArray(data)) {
      return data as CallbackLogEntry<TPayload>[];
    }
    return [];
  } catch {
    return [];
  }
};

export interface AppendCallbackInput<TPayload = unknown> {
  payload: TPayload;
  requestId?: string;
}

export const appendCallbackLog = async <TPayload = unknown>(input: AppendCallbackInput<TPayload>) => {
  await ensureStorage();
  const existing = await readCallbackLogs<TPayload>();
  const entry: CallbackLogEntry<TPayload> = {
    id: randomUUID(),
    payload: input.payload,
    receivedAt: new Date().toISOString()
  };
  if (input.requestId) {
    entry.requestId = input.requestId;
  }
  existing.push(entry);
  await fs.writeFile(CALLBACK_LOG_PATH, JSON.stringify(existing, null, 2), 'utf8');
  return entry;
};

export const CALLBACK_LOG_FILE = CALLBACK_LOG_PATH;
