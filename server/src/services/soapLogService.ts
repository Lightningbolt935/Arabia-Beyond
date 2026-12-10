import fs from 'fs';
import path from 'path';

export interface SoapLogEntry {
  id: string;
  timestamp: string;
  source: string;
  operation: string;
  requestXml: string;
  responseXml: string;
  durationMs: number;
  status: 'success' | 'error';
  errorMessage?: string;
}

interface SoapLogStore {
  entries: SoapLogEntry[];
}

const STORE_PATH = path.join(__dirname, '..', 'data', 'soapLogs.json');
const MAX_ENTRIES = 200;

function readStore(): SoapLogStore {
  try {
    if (!fs.existsSync(STORE_PATH)) return { entries: [] };
    return JSON.parse(fs.readFileSync(STORE_PATH, 'utf-8'));
  } catch { return { entries: [] }; }
}

function writeStore(store: SoapLogStore): void {
  fs.writeFileSync(STORE_PATH, JSON.stringify(store, null, 2), 'utf-8');
}

export function logSoapCall(
  source: string,
  operation: string,
  requestXml: string,
  responseXml: string,
  durationMs: number,
  status: 'success' | 'error',
  errorMessage?: string
): SoapLogEntry {
  const store = readStore();
  const entry: SoapLogEntry = {
    id: `soap_${Date.now().toString(36)}_${Math.random().toString(36).substring(2, 6)}`,
    timestamp: new Date().toISOString(),
    source, operation, requestXml, responseXml, durationMs, status, errorMessage,
  };
  store.entries.unshift(entry);
  if (store.entries.length > MAX_ENTRIES) store.entries.length = MAX_ENTRIES;
  writeStore(store);
  return entry;
}

export function getSoapLogs(options?: {
  source?: string;
  status?: string;
  limit?: number;
  offset?: number;
}): { entries: SoapLogEntry[]; total: number } {
  const store = readStore();
  let entries = store.entries;
  if (options?.source) entries = entries.filter(e => e.source === options.source);
  if (options?.status) entries = entries.filter(e => e.status === options.status);
  const total = entries.length;
  const offset = options?.offset || 0;
  const limit = options?.limit || 50;
  return { entries: entries.slice(offset, offset + limit), total };
}

export function getSoapLogById(id: string): SoapLogEntry | undefined {
  return readStore().entries.find(e => e.id === id);
}
