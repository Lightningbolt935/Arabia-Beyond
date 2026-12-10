import { useState } from 'react';

interface LogEntry {
  id: string;
  timestamp: string;
  actor: string;
  action: string;
  target: string;
  details: string;
  level: string;
}

interface Props {
  logs: LogEntry[];
  logTotal: number;
  onRefresh: () => void;
  logSearch: string;
  onSearchChange: (v: string) => void;
}

export default function AdminAuditLogsDesk({ logs, logTotal, onRefresh, logSearch, onSearchChange }: Props) {
  return (
    <div className="space-y-5 animate-in">
      <div className="flex items-center justify-between pb-3 border-b border-slate-200/50">
        <div>
          <h2 className="text-xl font-heading font-bold text-navy-800">Audit Logs</h2>
          <p className="text-xs text-slate-500 mt-0.5">{logTotal} total system events recorded</p>
        </div>
        <div className="flex items-center gap-2">
          <div className="relative">
            <svg className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>
            <input type="text" placeholder="Search logs..." value={logSearch} onChange={e => onSearchChange(e.target.value)}
              className="glass-input rounded-xl pl-10 pr-4 py-2 text-xs text-navy-800 placeholder-slate-400 focus:outline-none w-64 font-medium" />
          </div>
          <button onClick={onRefresh} className="glass-card rounded-xl px-3 py-2 text-xs font-bold text-navy-700 flex items-center gap-1.5">
            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" /></svg>
            Refresh
          </button>
        </div>
      </div>

      <div className="glass-card rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-slate-200/50 bg-slate-50/30">
                <th className="text-left text-[10px] text-slate-500 font-bold uppercase tracking-wider px-4 py-3">Time</th>
                <th className="text-left text-[10px] text-slate-500 font-bold uppercase tracking-wider px-4 py-3">Level</th>
                <th className="text-left text-[10px] text-slate-500 font-bold uppercase tracking-wider px-4 py-3">Actor</th>
                <th className="text-left text-[10px] text-slate-500 font-bold uppercase tracking-wider px-4 py-3">Action</th>
                <th className="text-left text-[10px] text-slate-500 font-bold uppercase tracking-wider px-4 py-3">Target</th>
                <th className="text-left text-[10px] text-slate-500 font-bold uppercase tracking-wider px-4 py-3">Details</th>
              </tr>
            </thead>
            <tbody>
              {logs.map(l => (
                <tr key={l.id} className="border-b border-slate-100/50 last:border-0 hover:bg-slate-50/30 transition-colors">
                  <td className="px-4 py-3 text-[10px] text-slate-500 font-medium whitespace-nowrap">{new Date(l.timestamp).toLocaleString()}</td>
                  <td className="px-4 py-3">
                    <span className={`text-[9px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md border ${
                      l.level === 'error' ? 'bg-red-50 text-red-600 border-red-100' : l.level === 'warn' ? 'bg-amber-50 text-amber-600 border-amber-100' : 'bg-emerald-50 text-emerald-600 border-emerald-100'
                    }`}>{l.level}</span>
                  </td>
                  <td className="px-4 py-3 text-xs text-navy-800 font-semibold">{l.actor}</td>
                  <td className="px-4 py-3"><code className="text-[10px] font-mono text-navy-700 font-semibold bg-emerald-50 px-2 py-0.5 rounded border border-emerald-100">{l.action}</code></td>
                  <td className="px-4 py-3 text-xs text-slate-600 font-medium">{l.target}</td>
                  <td className="px-4 py-3 text-xs text-slate-600 max-w-xs truncate font-medium" title={l.details}>{l.details}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {logs.length === 0 && <div className="text-center text-slate-400 py-12 text-xs font-medium">No audit logs found</div>}
      </div>
    </div>
  );
}
