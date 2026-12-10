import { useState } from 'react';

interface TopPick {
  id: string;
  destination: string;
  image: string;
  type: string;
  dates: string;
  price: string;
  airline: string;
  priority: number;
  enabled: boolean;
  updatedAt: string;
}

interface Props {
  picks: TopPick[];
  onRefresh: () => void;
  api: (path: string, opts?: RequestInit) => Promise<any>;
}

export default function AdminTopPicksDesk({ picks, onRefresh, api }: Props) {
  const [newPick, setNewPick] = useState(false);
  const [editingPick, setEditingPick] = useState<TopPick | null>(null);
  const [pickForm, setPickForm] = useState({ destination: '', image: '', type: 'Round Trip', dates: '', price: '', airline: '' });

  async function savePick() {
    if (editingPick) {
      await api(`/top-picks/${editingPick.id}`, { method: 'PUT', body: JSON.stringify(pickForm) });
    } else {
      await api('/top-picks', { method: 'POST', body: JSON.stringify({ ...pickForm, enabled: true }) });
    }
    setEditingPick(null); setNewPick(false);
    setPickForm({ destination: '', image: '', type: 'Round Trip', dates: '', price: '', airline: '' });
    onRefresh();
  }

  async function deletePick(id: string) {
    await api(`/top-picks/${id}`, { method: 'DELETE' });
    onRefresh();
  }

  async function togglePick(p: TopPick) {
    await api(`/top-picks/${p.id}`, { method: 'PUT', body: JSON.stringify({ enabled: !p.enabled }) });
    onRefresh();
  }

  function startEdit(p: TopPick) {
    setEditingPick(p);
    setPickForm({ destination: p.destination, image: p.image, type: p.type, dates: p.dates, price: p.price, airline: p.airline });
    setNewPick(true);
  }

  return (
    <div className="space-y-5 animate-in">
      <div className="flex items-center justify-between pb-3 border-b border-slate-200/50">
        <div>
          <h2 className="text-xl font-heading font-bold text-navy-800">Top Picks</h2>
          <p className="text-xs text-slate-500 mt-0.5">Manage homepage deal cards</p>
        </div>
        <button onClick={() => { setNewPick(true); setEditingPick(null); setPickForm({ destination: '', image: '', type: 'Round Trip', dates: '', price: '', airline: '' }); }}
          className="bg-navy-800 text-white text-xs font-bold px-4 py-2 rounded-xl hover:bg-navy-700 transition-all shadow-sm flex items-center gap-1.5">
          <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" /></svg>
          Add Pick
        </button>
      </div>

      {newPick && (
        <div className="glass-card rounded-2xl p-5 border-l-4 border-navy-800">
          <h3 className="text-xs font-heading font-bold text-navy-800 mb-3">{editingPick ? 'Edit Pick' : 'New Top Pick'}</h3>
          <div className="grid grid-cols-2 gap-3 mb-4">
            <input placeholder="Destination *" value={pickForm.destination} onChange={e => setPickForm({ ...pickForm, destination: e.target.value })}
              className="glass-input rounded-xl px-4 py-2.5 text-xs font-medium focus:outline-none" />
            <input placeholder="Price *" value={pickForm.price} onChange={e => setPickForm({ ...pickForm, price: e.target.value })}
              className="glass-input rounded-xl px-4 py-2.5 text-xs font-medium focus:outline-none" />
            <input placeholder="Airline" value={pickForm.airline} onChange={e => setPickForm({ ...pickForm, airline: e.target.value })}
              className="glass-input rounded-xl px-4 py-2.5 text-xs font-medium focus:outline-none" />
            <input placeholder="Dates (e.g. 12 Sep - 24 Sep)" value={pickForm.dates} onChange={e => setPickForm({ ...pickForm, dates: e.target.value })}
              className="glass-input rounded-xl px-4 py-2.5 text-xs font-medium focus:outline-none" />
            <input placeholder="Image URL" value={pickForm.image} onChange={e => setPickForm({ ...pickForm, image: e.target.value })}
              className="glass-input rounded-xl px-4 py-2.5 text-xs font-medium focus:outline-none col-span-2" />
            <select value={pickForm.type} onChange={e => setPickForm({ ...pickForm, type: e.target.value })}
              className="glass-input rounded-xl px-4 py-2.5 text-xs font-medium focus:outline-none">
              <option value="Round Trip">Round Trip</option>
              <option value="One Way">One Way</option>
            </select>
          </div>
          <div className="flex gap-2">
            <button onClick={savePick} disabled={!pickForm.destination || !pickForm.price}
              className="bg-navy-800 text-white text-xs font-bold px-5 py-2 rounded-xl hover:bg-navy-700 disabled:opacity-50 transition-colors">
              {editingPick ? 'Update Pick' : 'Create Pick'}
            </button>
            <button onClick={() => { setNewPick(false); setEditingPick(null); }}
              className="glass-card text-slate-600 text-xs font-bold px-5 py-2 rounded-xl hover:bg-slate-100 transition-colors">Cancel</button>
          </div>
        </div>
      )}

      <div className="space-y-3">
        {picks.map(p => (
          <div key={p.id} className={`glass-card rounded-2xl overflow-hidden transition-all ${p.enabled ? '' : 'opacity-60'} flex`}>
            {p.image ? (
              <img src={p.image} alt={p.destination} className="w-32 h-28 object-cover shrink-0" />
            ) : (
              <div className="w-32 h-28 shrink-0 bg-slate-100 flex items-center justify-center text-slate-300">
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>
              </div>
            )}
            <div className="flex-1 p-4 flex flex-col justify-between">
              <div className="flex items-start justify-between">
                <div>
                  <div className="text-sm font-heading font-bold text-navy-800">{p.destination}</div>
                  <div className="text-[11px] text-slate-500 mt-0.5 font-medium">{p.airline} • {p.type} • {p.dates}</div>
                </div>
                <div className="text-lg font-black text-navy-800 tracking-tight">{p.price}</div>
              </div>
              <div className="flex items-center gap-3 pt-2.5 border-t border-slate-200/50 mt-2">
                <span className="text-[9px] font-bold text-slate-500 bg-slate-100 px-2 py-0.5 rounded-md uppercase tracking-wider">Priority: {p.priority}</span>
                <button onClick={() => togglePick(p)}
                  className={`text-[9px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md transition-colors ${p.enabled ? 'bg-emerald-50 text-emerald-600 border border-emerald-200' : 'bg-red-50 text-red-600 border border-red-200'}`}>
                  {p.enabled ? 'Active' : 'Disabled'}
                </button>
                <div className="flex-1" />
                <button onClick={() => startEdit(p)} className="text-[10px] text-navy-700 hover:text-navy-900 font-semibold px-2 py-1 rounded-lg hover:bg-slate-50 transition-colors">Edit</button>
                <button onClick={() => deletePick(p.id)} className="text-[10px] text-red-500 hover:text-red-700 font-semibold px-2 py-1 rounded-lg hover:bg-red-50 transition-colors">Delete</button>
              </div>
            </div>
          </div>
        ))}
        {picks.length === 0 && <div className="text-center glass-card rounded-2xl text-slate-400 py-12 text-xs font-medium">No top picks configured yet</div>}
      </div>
    </div>
  );
}
