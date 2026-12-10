import { useState, useEffect, useCallback } from 'react';

interface QueueEntry {
  queueId: string;
  orderId: string;
  status: string;
  queuedAt: string;
  scheduledIssuanceAt: string;
  pnr: string | null;
  issuedAt: string | null;
  passengerName: string;
  flightSummary: string;
  departureDate: string;
  minutesUntilIssuance: number;
  isOverdue: boolean;
  overriddenBy: string | null;
}

interface QueueStats {
  pending: number;
  processing: number;
  issuedToday: number;
  failed: number;
  overridden: number;
  total: number;
}

interface Props {
  api: (path: string, opts?: RequestInit) => Promise<any>;
}

export default function AdminQueueDesk({ api }: Props) {
  const [entries, setEntries] = useState<QueueEntry[]>([]);
  const [stats, setStats] = useState<QueueStats | null>(null);
  const [statusFilter, setStatusFilter] = useState('pending');
  const [forcingIssue, setForcingIssue] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [countdowns, setCountdowns] = useState<Record<string, string>>({});

  const BASE = (import.meta.env && import.meta.env.VITE_API_BASE) || '';

  const fetchData = useCallback(async () => {
    try {
      const token = sessionStorage.getItem('admin_token') || '';
      const params = new URLSearchParams({ status: statusFilter });
      if (searchQuery) params.set('search', searchQuery);
      const [listRes, statsRes] = await Promise.all([
        fetch(`${BASE}/api/queue/list?${params}`, { headers: { Authorization: `Bearer ${token}` } }).then(r => r.json()),
        fetch(`${BASE}/api/queue/stats`, { headers: { Authorization: `Bearer ${token}` } }).then(r => r.json()),
      ]);
      setEntries(listRes.entries || []);
      setStats(statsRes);
    } catch { /* silent */ }
  }, [statusFilter, searchQuery, BASE]);

  useEffect(() => { fetchData(); }, [fetchData]);

  useEffect(() => {
    const interval = setInterval(fetchData, 30000);
    return () => clearInterval(interval);
  }, [fetchData]);

  useEffect(() => {
    const interval = setInterval(() => {
      const next: Record<string, string> = {};
      for (const e of entries) {
        if (e.status !== 'pending') continue;
        const diff = new Date(e.scheduledIssuanceAt).getTime() - Date.now();
        if (diff <= 0) { next[e.queueId] = '⚠️ Overdue'; continue; }
        const mins = Math.floor(diff / 60000);
        const secs = Math.floor((diff % 60000) / 1000);
        next[e.queueId] = `${mins}m ${secs}s`;
      }
      setCountdowns(next);
    }, 1000);
    return () => clearInterval(interval);
  }, [entries]);

  async function forceIssue(queueId: string) {
    setForcingIssue(queueId);
    try {
      const token = sessionStorage.getItem('admin_token') || '';
      const res = await fetch(`${BASE}/api/queue/${queueId}/force-issue`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      });
      const data = await res.json();
      if (data.success) fetchData();
      else alert(`Force issue failed: ${data.error || 'Unknown error'}`);
    } catch (err: any) { alert(`Network error: ${err.message}`); }
    setForcingIssue(null);
  }

  async function bulkIssue() {
    for (const id of selectedIds) { await forceIssue(id); }
    setSelectedIds(new Set());
  }

  function toggleSelect(id: string) {
    setSelectedIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  }

  function toggleSelectAll() {
    if (selectedIds.size === filteredEntries.length) setSelectedIds(new Set());
    else setSelectedIds(new Set(filteredEntries.map(e => e.queueId)));
  }

  const filteredEntries = entries.filter(e => {
    if (!searchQuery) return true;
    const q = searchQuery.toLowerCase();
    return e.orderId.toLowerCase().includes(q) || e.passengerName?.toLowerCase().includes(q) || e.flightSummary?.toLowerCase().includes(q) || (e.pnr || '').toLowerCase().includes(q);
  });

  const statusColors: Record<string, string> = {
    pending: 'bg-amber-50 text-amber-700 border-amber-200',
    processing: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    issued: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    overridden: 'bg-[#D4AF37]/15 text-[#8a6d10] border-[#D4AF37]/30',
    failed: 'bg-red-50 text-red-700 border-red-200',
  };

  return (
    <div className="space-y-5 animate-in">
      <div className="flex items-center justify-between pb-3 border-b border-slate-200/50">
        <div>
          <h2 className="text-xl font-heading font-bold text-navy-800">Ticket Queue</h2>
          <p className="text-xs text-slate-500 mt-0.5">96-hour deferred ticket issuance engine with live countdowns</p>
        </div>
        <div className="flex items-center gap-2">
          {selectedIds.size > 0 && (
            <button onClick={bulkIssue} className="bg-emerald-600 text-white text-xs font-bold px-3 py-2 rounded-xl hover:bg-emerald-700 transition-all shadow-sm flex items-center gap-1.5">
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" /></svg>
              Issue {selectedIds.size}
            </button>
          )}
          <button onClick={fetchData} className="glass-card rounded-xl px-3 py-2 text-xs font-bold text-navy-700 flex items-center gap-1.5">
            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" /></svg>
            Refresh
          </button>
        </div>
      </div>

      {/* Stats bar */}
      {stats && (
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
          {[
            { label: 'Pending', value: stats.pending, color: 'from-amber-400 to-orange-400', icon: '⏳' },
            { label: 'Processing', value: stats.processing, color: 'from-[#064E3B] to-[#047857]', icon: '⚙️' },
            { label: 'Issued Today', value: stats.issuedToday, color: 'from-emerald-400 to-teal-500', icon: '✅' },
            { label: 'Overridden', value: stats.overridden, color: 'from-[#D4AF37] to-amber-500', icon: '⚡' },
            { label: 'Failed', value: stats.failed, color: 'from-red-400 to-red-600', icon: '❌' },
          ].map(s => (
            <div key={s.label} className="glass-card rounded-xl p-3 relative overflow-hidden">
              <div className={`absolute top-0 right-0 w-14 h-14 bg-gradient-to-br ${s.color} opacity-[0.06] rounded-bl-[50px]`} />
              <div className="text-[10px] text-slate-500 font-semibold mb-0.5">{s.label}</div>
              <div className="text-lg font-heading font-bold text-navy-800">{s.value}</div>
            </div>
          ))}
        </div>
      )}

      {/* Search + Filter */}
      <div className="flex items-center gap-3">
        <div className="relative flex-1">
          <svg className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>
          <input
            type="text" placeholder="Search by order ID, passenger, route, PNR..."
            value={searchQuery} onChange={e => setSearchQuery(e.target.value)}
            className="w-full glass-input rounded-xl pl-10 pr-4 py-2 text-xs text-navy-800 placeholder-slate-400 focus:outline-none transition-all font-medium"
          />
        </div>
        <div className="flex gap-1.5">
          {['pending', 'issued', 'overridden', 'failed', ''].map(f => (
            <button key={f || 'all'} onClick={() => setStatusFilter(f)}
              className={`px-3 py-1.5 rounded-lg text-[10px] font-bold transition-all ${
                statusFilter === f ? 'bg-navy-800 text-white shadow-sm' : 'glass-card text-slate-500 hover:text-navy-700'
              }`}
            >{f === '' ? 'All' : f.charAt(0).toUpperCase() + f.slice(1)}</button>
          ))}
        </div>
      </div>

      {/* Queue table */}
      <div className="glass-card rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-slate-200/50 bg-slate-50/30">
                <th className="w-10 px-3 py-3">
                  <input type="checkbox" checked={selectedIds.size > 0 && selectedIds.size === filteredEntries.length}
                    onChange={toggleSelectAll} className="rounded border-slate-300" />
                </th>
                {['Booking Ref', 'Route', 'Passenger', 'Queued', 'Countdown', 'Status', 'Actions'].map(h => (
                  <th key={h} className="text-left text-[10px] text-slate-500 font-bold uppercase tracking-wider px-3 py-3">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filteredEntries.map(entry => (
                <tr key={entry.queueId} className={`border-b border-slate-100/50 last:border-0 hover:bg-slate-50/30 transition-colors ${entry.isOverdue && entry.status === 'pending' ? 'bg-red-50/20' : ''}`}>
                  <td className="px-3 py-3">
                    <input type="checkbox" checked={selectedIds.has(entry.queueId)} onChange={() => toggleSelect(entry.queueId)}
                      className="rounded border-slate-300" disabled={entry.status !== 'pending'} />
                  </td>
                  <td className="px-3 py-3">
                    <code className="text-[10px] font-mono text-navy-600 bg-slate-100/50 px-2 py-0.5 rounded">{entry.orderId.substring(0, 12)}...</code>
                  </td>
                  <td className="px-3 py-3 text-[11px] font-semibold text-navy-700">{entry.flightSummary}</td>
                  <td className="px-3 py-3 text-[11px] text-slate-500">{entry.passengerName}</td>
                  <td className="px-3 py-3 text-[11px] text-slate-500">{new Date(entry.queuedAt).toLocaleString('en-GB', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })}</td>
                  <td className={`px-3 py-3 text-[11px] font-mono font-bold ${entry.isOverdue && entry.status === 'pending' ? 'text-red-600' : 'text-slate-600'}`}>
                    {entry.status === 'pending' ? (countdowns[entry.queueId] || '—') : '—'}
                  </td>
                  <td className="px-3 py-3">
                    <span className={`text-[9px] font-bold uppercase tracking-wide px-2 py-1 rounded-md border ${statusColors[entry.status] || 'bg-slate-50 text-slate-600 border-slate-200'}`}>
                      {entry.status}{entry.overriddenBy ? ` (${entry.overriddenBy})` : ''}
                    </span>
                  </td>
                  <td className="px-3 py-3">
                    {entry.status === 'pending' && (
                      <button onClick={() => forceIssue(entry.queueId)} disabled={forcingIssue === entry.queueId}
                        className="text-[10px] font-bold text-white bg-navy-800 hover:bg-navy-700 px-2.5 py-1.5 rounded-lg transition-all disabled:opacity-50 flex items-center gap-1 whitespace-nowrap">
                        {forcingIssue === entry.queueId ? (
                          <><svg className="w-3 h-3 animate-spin" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth={4} /><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" /></svg> Issuing...</>
                        ) : '⚡ Issue Now'}
                      </button>
                    )}
                    {(entry.status === 'issued' || entry.status === 'overridden') && (
                      <span className="text-[10px] font-mono text-emerald-700 bg-emerald-50 px-2 py-1 rounded">{entry.pnr}</span>
                    )}
                    {entry.status === 'failed' && (
                      <button onClick={() => forceIssue(entry.queueId)} disabled={forcingIssue === entry.queueId}
                        className="text-[10px] font-bold text-red-600 hover:text-red-800 underline underline-offset-2">Retry</button>
                    )}
                  </td>
                </tr>
              ))}
              {filteredEntries.length === 0 && (
                <tr><td colSpan={8} className="text-center text-slate-400 py-12 text-xs font-medium">No entries in this queue state</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
      <p className="text-[10px] text-slate-400 text-center">Auto-refreshes every 30s • Queue processed every 60s by server scheduler</p>
    </div>
  );
}
