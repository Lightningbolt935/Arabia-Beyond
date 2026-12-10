type GdssSource = 'AMADEUS_SOAP' | 'AMADEUS_REST' | 'GALILEO';

interface LatencyEntry {
  source: GdssSource;
  operation: string;
  durationMs: number;
  status: 'success' | 'error';
  timestamp: string;
}

const MAX_ENTRIES_PER_GDS = 1000;
const buffer: LatencyEntry[] = [];

export function recordLatency(
  source: GdssSource,
  operation: string,
  durationMs: number,
  status: 'success' | 'error'
): void {
  buffer.unshift({
    source,
    operation,
    durationMs,
    status,
    timestamp: new Date().toISOString(),
  });
  const counts: Record<string, number> = { AMADEUS_SOAP: 0, AMADEUS_REST: 0, GALILEO: 0 };
  for (let i = buffer.length - 1; i >= 0; i--) {
    const s = buffer[i].source;
    counts[s] = (counts[s] || 0) + 1;
    if (counts[s] > MAX_ENTRIES_PER_GDS) buffer.splice(i, 1);
  }
}

export function getLatencySummary(): {
  sources: {
    source: GdssSource;
    avgLatencyMs: number;
    p95LatencyMs: number;
    p99LatencyMs: number;
    totalRequests: number;
    errorRate: number;
    lastMinuteRequests: number;
  }[];
} {
  const groups: Record<string, LatencyEntry[]> = { AMADEUS_SOAP: [], AMADEUS_REST: [], GALILEO: [] };
  for (const e of buffer) groups[e.source]?.push(e);

  const now = Date.now();
  const sources = (Object.entries(groups) as [GdssSource, LatencyEntry[]][]).map(([source, entries]) => {
    const sorted = [...entries].sort((a, b) => a.durationMs - b.durationMs);
    const n = sorted.length;
    const avgLatencyMs = n ? Math.round(sorted.reduce((s, e) => s + e.durationMs, 0) / n) : 0;
    const p95LatencyMs = n ? sorted[Math.ceil(n * 0.95) - 1]?.durationMs || 0 : 0;
    const p99LatencyMs = n ? sorted[Math.ceil(n * 0.99) - 1]?.durationMs || 0 : 0;
    const errors = entries.filter(e => e.status === 'error').length;
    const errorRate = n ? Math.round((errors / n) * 100) : 0;
    const lastMinuteRequests = entries.filter(e => now - new Date(e.timestamp).getTime() < 60000).length;
    return { source, avgLatencyMs, p95LatencyMs, p99LatencyMs, totalRequests: n, errorRate, lastMinuteRequests };
  });

  return { sources };
}

export function getLatencyHistory(source?: GdssSource, limit = 200): LatencyEntry[] {
  let entries = source ? buffer.filter(e => e.source === source) : [...buffer];
  return entries.slice(0, limit);
}
