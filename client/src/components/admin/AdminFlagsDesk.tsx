import { useState } from 'react';

interface Flag {
  key: string;
  description: string;
  enabled: boolean;
  updatedAt: string;
  updatedBy: string;
}

interface Props {
  flags: Flag[];
  onRefresh: () => void;
  api: (path: string, opts?: RequestInit) => Promise<any>;
}

export default function AdminFlagsDesk({ flags, onRefresh, api }: Props) {
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ key: '', description: '' });

  async function toggleFlag(key: string) {
    await api(`/flags/${key}/toggle`, { method: 'PATCH' });
    onRefresh();
  }

  async function addFlag() {
    if (!form.key.trim()) return;
    await api('/flags', { method: 'POST', body: JSON.stringify({ key: form.key.trim().replace(/\s+/g, '_').toLowerCase(), description: form.description, enabled: false }) });
    setForm({ key: '', description: '' }); setShowForm(false);
    onRefresh();
  }

  async function removeFlag(key: string) {
    await api(`/flags/${key}`, { method: 'DELETE' });
    onRefresh();
  }

  return (
    <div className="space-y-5 animate-in">
      <div className="flex items-center justify-between pb-3 border-b border-slate-200/50">
        <div>
          <h2 className="text-xl font-heading font-bold text-navy-800">Feature Flags</h2>
          <p className="text-xs text-slate-500 mt-0.5">Toggle features on and off across the platform</p>
        </div>
        <button onClick={() => setShowForm(!showForm)}
          className="bg-navy-800 text-white text-xs font-bold px-4 py-2 rounded-xl hover:bg-navy-700 transition-all shadow-sm flex items-center gap-1.5">
          <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" /></svg>
          Add Flag
        </button>
      </div>

      {showForm && (
        <div className="glass-card rounded-2xl p-5 border-l-4 border-navy-800">
          <h3 className="text-xs font-heading font-bold text-navy-800 mb-3">New Feature Flag</h3>
          <div className="grid grid-cols-2 gap-3 mb-4">
            <input placeholder="Flag key (e.g. dark_mode)" value={form.key} onChange={e => setForm({ ...form, key: e.target.value })}
              className="glass-input rounded-xl px-4 py-2.5 text-xs font-medium focus:outline-none" />
            <input placeholder="Description" value={form.description} onChange={e => setForm({ ...form, description: e.target.value })}
              className="glass-input rounded-xl px-4 py-2.5 text-xs font-medium focus:outline-none" />
          </div>
          <div className="flex gap-2">
            <button onClick={addFlag} disabled={!form.key.trim()}
              className="bg-navy-800 text-white text-xs font-bold px-5 py-2 rounded-xl hover:bg-navy-700 disabled:opacity-50 transition-colors">Create Flag</button>
            <button onClick={() => { setShowForm(false); setForm({ key: '', description: '' }); }}
              className="glass-card text-slate-600 text-xs font-bold px-5 py-2 rounded-xl hover:bg-slate-100 transition-colors">Cancel</button>
          </div>
        </div>
      )}

      <div className="glass-card rounded-2xl overflow-hidden">
        <table className="w-full">
          <thead>
            <tr className="border-b border-slate-200/50 bg-slate-50/30">
              <th className="text-left text-[10px] text-slate-500 font-bold uppercase tracking-wider px-5 py-3">Flag</th>
              <th className="text-left text-[10px] text-slate-500 font-bold uppercase tracking-wider px-5 py-3">Description</th>
              <th className="text-center text-[10px] text-slate-500 font-bold uppercase tracking-wider px-5 py-3">Status</th>
              <th className="text-right text-[10px] text-slate-500 font-bold uppercase tracking-wider px-5 py-3">Updated</th>
              <th className="text-right text-[10px] text-slate-500 font-bold uppercase tracking-wider px-5 py-3">Actions</th>
            </tr>
          </thead>
          <tbody>
            {flags.map(f => (
              <tr key={f.key} className="border-b border-slate-100/50 last:border-0 hover:bg-slate-50/30 transition-colors group">
                <td className="px-5 py-3">
                  <code className="text-[11px] font-mono text-navy-700 font-semibold bg-slate-100/50 px-2 py-0.5 rounded border border-slate-200">{f.key}</code>
                </td>
                <td className="px-5 py-3 text-xs text-slate-600 font-medium">{f.description}</td>
                <td className="px-5 py-3 text-center">
                  <button onClick={() => toggleFlag(f.key)}
                    className={`relative w-11 h-5.5 rounded-full transition-all duration-300 shadow-inner ${f.enabled ? 'bg-emerald-500' : 'bg-slate-300'}`}>
                    <div className={`absolute top-0.5 w-4.5 h-4.5 bg-white rounded-full shadow-sm transition-all duration-300 ${f.enabled ? 'left-[23px]' : 'left-0.5'}`} />
                  </button>
                </td>
                <td className="px-5 py-3 text-[10px] text-slate-400 text-right font-medium">{new Date(f.updatedAt).toLocaleDateString()}</td>
                <td className="px-5 py-3 text-right">
                  <button onClick={() => removeFlag(f.key)} className="text-[10px] font-semibold text-red-500 hover:text-red-700 px-2 py-1 rounded-lg opacity-0 group-hover:opacity-100 transition-all hover:bg-red-50">Delete</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {flags.length === 0 && <div className="text-center text-slate-400 py-12 text-xs font-medium">No feature flags configured</div>}
      </div>
    </div>
  );
}
