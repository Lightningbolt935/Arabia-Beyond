import { useState, useEffect, useCallback } from 'react';

interface SurgeRule {
  id: string;
  description: string;
  type: 'time_of_day' | 'day_of_week' | 'seasonal';
  factor: number;
  enabled: boolean;
  config: Record<string, any>;
  createdAt: string;
  updatedAt: string;
}

interface Props {
  api: (path: string, opts?: RequestInit) => Promise<any>;
}

const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export default function AdminSurgeDesk({ api }: Props) {
  const [rules, setRules] = useState<SurgeRule[]>([]);
  const [multiplier, setMultiplier] = useState(1.0);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ description: '', type: 'time_of_day' as SurgeRule['type'], factor: 1.2, config: '{}' });
  const [editingId, setEditingId] = useState<string | null>(null);

  const fetchRules = useCallback(async () => {
    const data = await api('/surge');
    setRules(Array.isArray(data) ? data : []);
    const multData = await api('/surge/multiplier');
    setMultiplier(multData.multiplier ?? 1.0);
  }, [api]);

  useEffect(() => { fetchRules(); }, [fetchRules]);

  function parseConfig(type: string): Record<string, any> {
    try { return JSON.parse(form.config); }
    catch { return type === 'time_of_day' ? { startHour: 8, endHour: 20 } : type === 'day_of_week' ? { days: [0, 6] } : { months: [6, 7, 8] }; }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const config = parseConfig(form.type);
    const payload = { description: form.description, type: form.type, factor: form.factor, enabled: true, config };
    if (editingId) {
      await api(`/surge/${editingId}`, { method: 'PUT', body: JSON.stringify(payload) });
    } else {
      await api('/surge', { method: 'POST', body: JSON.stringify(payload) });
    }
    setShowForm(false); setEditingId(null);
    setForm({ description: '', type: 'time_of_day', factor: 1.2, config: '{}' });
    fetchRules();
  }

  async function toggleRule(rule: SurgeRule) {
    await api(`/surge/${rule.id}`, { method: 'PUT', body: JSON.stringify({ enabled: !rule.enabled }) });
    fetchRules();
  }

  async function deleteRule(id: string) {
    await api(`/surge/${id}`, { method: 'DELETE' });
    fetchRules();
  }

  function editRule(rule: SurgeRule) {
    setEditingId(rule.id);
    setForm({ description: rule.description, type: rule.type, factor: rule.factor, config: JSON.stringify(rule.config) });
    setShowForm(true);
  }

  function getTypeLabel(type: string): string {
    return { time_of_day: '⏰ Time of Day', day_of_week: '📅 Day of Week', seasonal: '🌤️ Seasonal' }[type] || type;
  }

  function getConfigSummary(rule: SurgeRule): string {
    if (rule.type === 'time_of_day') return `${rule.config.startHour || '?'}:00 – ${rule.config.endHour || '?'}:00`;
    if (rule.type === 'day_of_week') return (rule.config.days || []).map((d: number) => DAY_NAMES[d]).join(', ');
    if (rule.type === 'seasonal') return (rule.config.months || []).map((m: number) => MONTH_NAMES[m - 1]).join(', ');
    return '';
  }

  return (
    <div className="space-y-5 animate-in">
      <div className="flex items-center justify-between pb-3 border-b border-slate-200/50">
        <div>
          <h2 className="text-xl font-heading font-bold text-navy-800">Surge Pricing</h2>
          <p className="text-xs text-slate-500 mt-0.5">Temporal commission multipliers for peak demand periods</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="glass-card rounded-xl px-4 py-2 flex items-center gap-2">
            <span className="text-[10px] text-slate-500 font-medium">Current Multiplier:</span>
            <span className={`text-lg font-heading font-bold ${multiplier > 1 ? 'text-amber-600' : 'text-emerald-600'}`}>×{multiplier}</span>
          </div>
          <button onClick={() => { setShowForm(true); setEditingId(null); setForm({ description: '', type: 'time_of_day', factor: 1.2, config: '{}' }); }}
            className="bg-navy-800 text-white text-xs font-bold px-4 py-2 rounded-xl hover:bg-navy-700 transition-all shadow-sm flex items-center gap-1.5">
            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" /></svg>
            Add Rule
          </button>
        </div>
      </div>

      {/* Add/Edit Form */}
      {showForm && (
        <div className="glass-card rounded-2xl p-5 border-l-4 border-amber-500">
          <h3 className="text-xs font-heading font-bold text-navy-800 mb-3">{editingId ? 'Edit' : 'New'} Surge Rule</h3>
          <form onSubmit={handleSubmit} className="space-y-3">
            <div className="grid grid-cols-4 gap-3">
              <input placeholder="Description" value={form.description} onChange={e => setForm({ ...form, description: e.target.value })}
                className="glass-input rounded-xl px-3 py-2 text-xs font-medium focus:outline-none" required />
              <select value={form.type} onChange={e => setForm({ ...form, type: e.target.value as SurgeRule['type'] })}
                className="glass-input rounded-xl px-3 py-2 text-xs font-medium focus:outline-none">
                <option value="time_of_day">Time of Day</option>
                <option value="day_of_week">Day of Week</option>
                <option value="seasonal">Seasonal</option>
              </select>
              <div>
                <input type="number" step="0.1" placeholder="Factor (e.g. 1.2)" value={form.factor} onChange={e => setForm({ ...form, factor: Number(e.target.value) })}
                  className="w-full glass-input rounded-xl px-3 py-2 text-xs font-medium focus:outline-none" required />
              </div>
              <input placeholder='Config JSON (e.g. {"startHour":8,"endHour":20})' value={form.config} onChange={e => setForm({ ...form, config: e.target.value })}
                className="glass-input rounded-xl px-3 py-2 text-xs font-mono font-medium focus:outline-none col-span-1" />
            </div>
            <div className="flex gap-2">
              <button type="submit" className="bg-navy-800 text-white text-xs font-bold px-4 py-2 rounded-xl hover:bg-navy-700 transition-colors">
                {editingId ? 'Update Rule' : 'Create Rule'}
              </button>
              <button type="button" onClick={() => { setShowForm(false); setEditingId(null); }}
                className="glass-card text-slate-600 text-xs font-bold px-4 py-2 rounded-xl hover:bg-slate-100 transition-colors">Cancel</button>
            </div>
          </form>
        </div>
      )}

      {/* Rules list */}
      <div className="space-y-2">
        {rules.map(rule => (
          <div key={rule.id} className={`glass-card rounded-2xl p-4 transition-all ${rule.enabled ? '' : 'opacity-60'}`}>
            <div className="flex items-center gap-4">
              <button onClick={() => toggleRule(rule)}
                className={`relative w-10 h-5 rounded-full transition-all duration-300 shadow-inner shrink-0 ${rule.enabled ? 'bg-emerald-500' : 'bg-slate-300'}`}>
                <div className={`absolute top-0.5 w-4 h-4 bg-white rounded-full shadow-sm transition-all duration-300 ${rule.enabled ? 'left-[22px]' : 'left-0.5'}`} />
              </button>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold text-navy-800">{rule.description}</span>
                  <span className="text-[9px] font-bold text-slate-500 bg-slate-100 px-2 py-0.5 rounded-full">{getTypeLabel(rule.type)}</span>
                </div>
                <div className="text-[10px] text-slate-500 mt-0.5">{getConfigSummary(rule)}</div>
              </div>
              <div className="text-lg font-heading font-bold text-amber-600 shrink-0">×{rule.factor}</div>
              <div className="flex gap-1 shrink-0">
                <button onClick={() => editRule(rule)} className="text-[10px] font-bold text-navy-600 bg-slate-100 px-2.5 py-1 rounded-lg hover:bg-slate-200 transition-colors">Edit</button>
                <button onClick={() => deleteRule(rule.id)} className="text-[10px] font-bold text-red-600 bg-red-50 px-2.5 py-1 rounded-lg hover:bg-red-100 transition-colors">Delete</button>
              </div>
            </div>
          </div>
        ))}
        {rules.length === 0 && !showForm && (
          <div className="text-center text-slate-400 py-12 text-xs font-medium">No surge pricing rules configured</div>
        )}
      </div>
    </div>
  );
}
