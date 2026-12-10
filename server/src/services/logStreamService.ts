import { Response } from 'express';

interface LogEvent {
  id: string;
  timestamp: string;
  level: 'info' | 'warn' | 'error' | 'debug';
  source: string;
  message: string;
  metadata?: Record<string, any>;
}

const MAX_BUFFER = 500;
const eventBuffer: LogEvent[] = [];
let eventIdCounter = 0;
const clients: Set<Response> = new Set();

function addEvent(level: LogEvent['level'], source: string, message: string, metadata?: Record<string, any>): void {
  const event: LogEvent = {
    id: `evt_${++eventIdCounter}`,
    timestamp: new Date().toISOString(),
    level,
    source,
    message,
    metadata,
  };
  eventBuffer.unshift(event);
  if (eventBuffer.length > MAX_BUFFER) eventBuffer.length = MAX_BUFFER;
  broadcast(event);
}

function broadcast(event: LogEvent): void {
  const data = JSON.stringify(event);
  for (const client of clients) {
    try {
      client.write(`data: ${data}\n\n`);
    } catch {
      clients.delete(client);
    }
  }
}

export function addInfoLog(source: string, message: string, metadata?: Record<string, any>): void {
  addEvent('info', source, message, metadata);
}

export function addWarnLog(source: string, message: string, metadata?: Record<string, any>): void {
  addEvent('warn', source, message, metadata);
}

export function addErrorLog(source: string, message: string, metadata?: Record<string, any>): void {
  addEvent('error', source, message, metadata);
}

export function addDebugLog(source: string, message: string, metadata?: Record<string, any>): void {
  addEvent('debug', source, message, metadata);
}

export function addClient(res: Response): void {
  clients.add(res);
  res.on('close', () => clients.delete(res));
}

export function getRecentLogs(limit = 100): LogEvent[] {
  return eventBuffer.slice(0, limit);
}

export function getClientCount(): number {
  return clients.size;
}
