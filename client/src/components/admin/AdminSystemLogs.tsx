import { useState, useEffect, useRef } from 'react';

interface LogEvent {
  id: string;
  timestamp: string;
  level: 'info' | 'warn' | 'error' | 'debug';
  source: string;
  message: string;
  metadata?: Record<string, any>;
}

interface SoapLogEntry {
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

interface Props {
  api: (path: string, opts?: RequestInit) => Promise<any>;
}

export default function AdminSystemLogs({ api }: Props) {
  const [liveLogs, setLiveLogs] = useState<LogEvent[]>([]);
  const [soapLogs, setSoapLogs] = useState<SoapLogEntry[]>([]);
  const [soapTotal, setSoapTotal] = useState(0);
  const [autoScroll, setAutoScroll] = useState(true);
  const [soapFilter, setSoapFilter] = useState('');
  const [soapSourceFilter, setSoapSourceFilter] = useState('');
  const [selectedSoap, setSelectedSoap] = useState<SoapLogEntry | null>(null);
  const logEndRef = useRef<HTMLDivElement>(null);
  const eventSourceRef = useRef<EventSource | null>(null);
  const [connected, setConnected] = useState(false);

  useEffect(() => {
    const token = sessionStorage.getItem('admin_token');
    const BASE = (import.meta.env && import.meta.env.VITE_API_BASE) || '';
    const es = new EventSource(`${BASE}/api/admin/logs/stream?token=${token}`);
    eventSourceRef.current = es;

    es.onopen = () => setConnected(true);
    es.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        if (data.type === 'connected') return;
        setLiveLogs(prev => [data, ...prev].slice(0, 500));
      } catch { /* ignore */ }
    };
    es.onerror = () => { setConnected(false); };

    return () => { es.close(); setConnected(false); };
  }, []);

  useEffect(() => {
    if (autoScroll && logEndRef.current) {
      logEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [liveLogs, autoScroll]);

  useEffect(() => {
    fetchSoapLogs();
  }, [soapFilter, soapSourceFilter]);

  async function fetchSoapLogs() {
    const params = new URLSearchParams();
    if (soapFilter) params.set('status', soapFilter);
    if (soapSourceFilter) params.set('source', soapSourceFilter);
    const data = await api(`/soap-logs?${params}`);
    setSoapLogs(data.entries || []);
    setSoapTotal(data.total || 0);
  }

  const levelColors: Record<string, string> = {
    info: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    warn: 'bg-amber-50 text-amber-700 border-amber-200',
    error: 'bg-red-50 text-red-700 border-red-200',
    debug: 'bg-slate-50 text-slate-600 border-slate-200',
  };

  return (
    <div className="space-y-5 animate-in">
      <div className="pb-3 border-b border-slate-200/50">
        <h2 className="text-xl font-heading font-bold text-navy-800">Live System Logs & SOAP Inspector</h2>
        <p className="text-xs text-slate-500 mt-0.5 flex items-center gap-2">
          <span className={`inline-block w-2 h-2 rounded-full ${connected ? 'bg-emerald-500 animate-pulse' : 'bg-red-500'}`} />
          {connected ? 'Streaming live' : 'Disconnected'}
        </p>
      </div>

      {/* Live Streaming Console */}
      <div className="glass-card rounded-2xl overflow-hidden">
        <div className="flex items-center justify-between px-4 py-3 border-b border-slate-200/50 bg-slate-50/30">
          <div className="flex items-center gap-2">
            <svg className="w-4 h-4 text-emerald-500" fill="currentColor" viewBox="0 0 24 24"><circle cx="12" cy="12" r="8" /></svg>
            <span className="text-xs font-heading font-bold text-navy-800">Live Console</span>
            <span className="text-[9px] text-slate-400 bg-slate-100 px-2 py-0.5 rounded-full font-mono">{liveLogs.length} events</span>
          </div>
          <label className="flex items-center gap-2 text-[10px] text-slate-500 cursor-pointer">
            <input type="checkbox" checked={autoScroll} onChange={() => setAutoScroll(!autoScroll)} className="rounded border-slate-300 w-3 h-3" />
            Auto-scroll
          </label>
        </div>
        <div className="h-80 overflow-y-auto p-3 font-mono text-[11px] leading-relaxed bg-slate-900/5" style={{ fontFamily: "'JetBrains Mono', 'Fira Code', monospace" }}>
          {liveLogs.length === 0 && (
            <div className="text-slate-400 italic text-center py-12">Waiting for log events...</div>
          )}
          {liveLogs.map(log => (
            <div key={log.id} className="flex items-start gap-2 py-1 px-2 rounded hover:bg-white/20 transition-colors">
              <span className="text-[9px] text-slate-400 w-16 shrink-0">{new Date(log.timestamp).toLocaleTimeString()}</span>
              <span className={`text-[9px] font-bold uppercase w-10 shrink-0 ${
                log.level === 'error' ? 'text-red-600' : log.level === 'warn' ? 'text-amber-600' : log.level === 'debug' ? 'text-slate-400' : 'text-emerald-700'
              }`}>{log.level}</span>
              <span className="text-[9px] text-slate-500 w-20 shrink-0 truncate">[{log.source}]</span>
              <span className="text-navy-700 flex-1">{log.message}</span>
            </div>
          ))}
          <div ref={logEndRef} />
        </div>
      </div>

      {/* SOAP XML Logs */}
      <div className="glass-card rounded-2xl p-5">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-xs font-heading font-bold text-navy-800 uppercase tracking-wider">SOAP XML Logs</h3>
          <button onClick={fetchSoapLogs} className="glass-card rounded-xl px-3 py-1.5 text-[10px] font-bold text-navy-700 flex items-center gap-1">
            <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" /></svg>
            Refresh
          </button>
        </div>

        {/* Filters */}
        <div className="flex items-center gap-3 mb-4">
          <select value={soapSourceFilter} onChange={e => setSoapSourceFilter(e.target.value)}
            className="glass-input rounded-xl px-3 py-1.5 text-[11px] font-medium focus:outline-none">
            <option value="">All Sources</option>
            <option value="AMADEUS_SOAP">Amadeus SOAP</option>
            <option value="AMADEUS_REST">Amadeus REST</option>
            <option value="GALILEO">Galileo</option>
          </select>
          <div className="flex gap-1">
            {['success', 'error', ''].map(s => (
              <button key={s || 'all'} onClick={() => setSoapFilter(s)}
                className={`px-2.5 py-1.5 rounded-lg text-[9px] font-bold transition-all ${
                  soapFilter === s ? 'bg-navy-800 text-white shadow-sm' : 'glass-card text-slate-500'
                }`}>{s === '' ? 'All' : s.charAt(0).toUpperCase() + s.slice(1)}</button>
            ))}
          </div>
          <span className="text-[10px] text-slate-400 ml-auto">{soapTotal} total</span>
        </div>

        {/* SOAP entries */}
        <div className="space-y-2 max-h-96 overflow-y-auto no-scrollbar">
          {soapLogs.map(entry => (
            <div key={entry.id}
              onClick={() => setSelectedSoap(selectedSoap?.id === entry.id ? null : entry)}
              className={`glass-card rounded-xl p-3 cursor-pointer transition-all ${
                selectedSoap?.id === entry.id ? 'border-navy-800/30 bg-slate-50/50' : ''
              }`}
            >
              <div className="flex items-center gap-3 text-[11px]">
                <span className={`w-2 h-2 rounded-full shrink-0 ${entry.status === 'success' ? 'bg-emerald-500' : 'bg-red-500'}`} />
                <code className="text-[10px] font-mono text-navy-600 bg-slate-100/50 px-2 py-0.5 rounded">{entry.operation}</code>
                <span className="text-slate-500 font-medium">{entry.source}</span>
                <span className="text-slate-400">{entry.durationMs}ms</span>
                <span className="text-slate-400 text-[9px] ml-auto">{new Date(entry.timestamp).toLocaleString()}</span>
              </div>
              {selectedSoap?.id === entry.id && (
                <div className="mt-3 grid grid-cols-2 gap-3 border-t border-slate-200/50 pt-3">
                  <div>
                    <div className="text-[9px] font-bold text-slate-500 uppercase tracking-wider mb-1">Request XML</div>
                    <pre className="text-[9px] bg-slate-900/5 rounded-lg p-3 overflow-x-auto max-h-48 text-navy-700 font-mono leading-relaxed">{entry.requestXml}</pre>
                  </div>
                  <div>
                    <div className="text-[9px] font-bold text-slate-500 uppercase tracking-wider mb-1">Response XML</div>
                    <pre className="text-[9px] bg-slate-900/5 rounded-lg p-3 overflow-x-auto max-h-48 text-navy-700 font-mono leading-relaxed">{entry.responseXml}</pre>
                  </div>
                  {entry.errorMessage && (
                    <div className="col-span-2">
                      <div className="text-[9px] font-bold text-red-600 uppercase tracking-wider mb-1">Error</div>
                      <div className="text-[10px] text-red-700 bg-red-50 rounded-lg p-2">{entry.errorMessage}</div>
                    </div>
                  )}
                </div>
              )}
            </div>
          ))}
          {soapLogs.length === 0 && (
            <div className="text-center text-slate-400 py-8 text-xs font-medium">No SOAP logs recorded yet</div>
          )}
        </div>
      </div>
    </div>
  );
}
