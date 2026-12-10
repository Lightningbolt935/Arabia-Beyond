import { useState, useEffect, useCallback } from 'react';

interface LatencySource {
  source: string;
  avgLatencyMs: number;
  p95LatencyMs: number;
  p99LatencyMs: number;
  totalRequests: number;
  errorRate: number;
  lastMinuteRequests: number;
}

interface Props {
  api: (path: string, opts?: RequestInit) => Promise<any>;
}

function LatencyGauge({ value, max, label, color }: { value: number; max: number; label: string; color: string }) {
  const pct = Math.min((value / max) * 100, 100);
  return (
    <div className="flex flex-col items-center">
      <div className="relative w-20 h-20">
        <svg className="w-20 h-20 -rotate-90" viewBox="0 0 72 72">
          <circle cx="36" cy="36" r="30" fill="none" stroke="#e2e8f0" strokeWidth="6" />
          <circle cx="36" cy="36" r="30" fill="none" stroke={color} strokeWidth="6" strokeDasharray={`${(pct / 100) * 188.5} 188.5`} strokeLinecap="round" />
        </svg>
        <div className="absolute inset-0 flex items-center justify-center">
          <span className="text-sm font-heading font-bold text-navy-800">{value}ms</span>
        </div>
      </div>
      <span className="text-[9px] text-slate-500 font-medium mt-1">{label}</span>
    </div>
  );
}

function MiniSparkline({ data, color }: { data: number[]; color: string }) {
  const max = Math.max(...data, 1);
  const w = 120, h = 28;
  const pts = data.map((v, i) => `${(i / (data.length - 1)) * w},${h - (v / max) * h}`).join(' ');
  return (
    <svg width={w} height={h} className="shrink-0">
      <polyline fill="none" stroke={color} strokeWidth="1.5" points={pts} />
    </svg>
  );
}

export default function AdminLatencyDesk({ api }: Props) {
  const [summary, setSummary] = useState<{ sources: LatencySource[] } | null>(null);
  const [selectedSource, setSelectedSource] = useState<string>('AMADEUS_SOAP');

  const fetchData = useCallback(async () => {
    const data = await api('/latency');
    setSummary(data);
  }, [api]);

  useEffect(() => { fetchData(); const interval = setInterval(fetchData, 15000); return () => clearInterval(interval); }, [fetchData]);

  if (!summary) return <div className="flex items-center justify-center h-64"><div className="w-8 h-8 border-2 border-navy-800 border-t-transparent rounded-full animate-spin" /></div>;

  const sourceColors: Record<string, string> = { AMADEUS_SOAP: '#064E3B', AMADEUS_REST: '#047857', GALILEO: '#D4AF37' };

  return (
    <div className="space-y-5 animate-in">
      <div className="pb-3 border-b border-slate-200/50">
        <h2 className="text-xl font-heading font-bold text-navy-800">GDS Latency Monitor</h2>
        <p className="text-xs text-slate-500 mt-0.5">Real-time GDS response time tracking for Amadeus SOAP, REST, and Galileo</p>
      </div>

      {/* Latency Gauges */}
      <div className="grid grid-cols-3 gap-3">
        {summary.sources.map(s => (
          <div key={s.source} className="glass-card rounded-2xl p-4 flex flex-col items-center">
            <LatencyGauge value={s.avgLatencyMs} max={Math.max(s.avgLatencyMs, 1000)} label={s.source.replace('_', ' ')} color={sourceColors[s.source] || '#064E3B'} />
            <div className="w-full mt-3 pt-3 border-t border-slate-200/50 grid grid-cols-2 gap-2 text-[10px]">
              <div><span className="text-slate-400">P95</span> <span className="font-bold text-navy-700 ml-1">{s.p95LatencyMs}ms</span></div>
              <div><span className="text-slate-400">P99</span> <span className="font-bold text-navy-700 ml-1">{s.p99LatencyMs}ms</span></div>
              <div><span className="text-slate-400">Errors</span> <span className={`font-bold ml-1 ${s.errorRate > 5 ? 'text-red-600' : 'text-emerald-600'}`}>{s.errorRate}%</span></div>
              <div><span className="text-slate-400">Reqs/min</span> <span className="font-bold text-navy-700 ml-1">{s.lastMinuteRequests}</span></div>
            </div>
          </div>
        ))}
      </div>

      {/* Detail table */}
      <div className="glass-card rounded-2xl p-5">
        <h3 className="text-xs font-heading font-bold text-navy-800 mb-3 uppercase tracking-wider">Source Comparison</h3>
        <table className="w-full">
          <thead>
            <tr className="border-b border-slate-200/50 text-left">
              <th className="text-[10px] text-slate-500 font-bold uppercase tracking-wider px-3 py-2">Source</th>
              <th className="text-[10px] text-slate-500 font-bold uppercase tracking-wider px-3 py-2">Avg</th>
              <th className="text-[10px] text-slate-500 font-bold uppercase tracking-wider px-3 py-2">P95</th>
              <th className="text-[10px] text-slate-500 font-bold uppercase tracking-wider px-3 py-2">P99</th>
              <th className="text-[10px] text-slate-500 font-bold uppercase tracking-wider px-3 py-2">Total Reqs</th>
              <th className="text-[10px] text-slate-500 font-bold uppercase tracking-wider px-3 py-2">Error Rate</th>
              <th className="text-[10px] text-slate-500 font-bold uppercase tracking-wider px-3 py-2">Reqs/min</th>
            </tr>
          </thead>
          <tbody>
            {summary.sources.map(s => (
              <tr key={s.source} className="border-b border-slate-100/50 last:border-0 hover:bg-slate-50/30 transition-colors">
                <td className="px-3 py-2.5 text-xs font-bold text-navy-700">{s.source.replace('_', ' ')}</td>
                <td className="px-3 py-2.5 text-xs font-mono font-bold text-navy-800">{s.avgLatencyMs}ms</td>
                <td className="px-3 py-2.5 text-xs font-mono text-slate-600">{s.p95LatencyMs}ms</td>
                <td className="px-3 py-2.5 text-xs font-mono text-slate-600">{s.p99LatencyMs}ms</td>
                <td className="px-3 py-2.5 text-xs font-mono text-navy-700">{s.totalRequests}</td>
                <td className="px-3 py-2.5">
                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded ${s.errorRate > 5 ? 'bg-red-50 text-red-600' : 'bg-emerald-50 text-emerald-600'}`}>{s.errorRate}%</span>
                </td>
                <td className="px-3 py-2.5 text-xs font-mono text-navy-700">{s.lastMinuteRequests}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <p className="text-[10px] text-slate-400 text-center">Auto-refreshes every 15s • Rolling buffer of last 1000 requests per GDS</p>
    </div>
  );
}
