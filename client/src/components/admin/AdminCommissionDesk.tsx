import { useState, useEffect, useCallback } from 'react';

interface Props {
  api: (path: string, opts?: RequestInit) => Promise<any>;
}

export default function AdminCommissionDesk({ api }: Props) {
  const [config, setConfig] = useState<any>(null);
  const [editFlatMarkup, setEditFlatMarkup] = useState(10);
  const [newRoute, setNewRoute] = useState({ origin: '', destination: '', markup: 0 });
  const [newCarrier, setNewCarrier] = useState({ carrier: '', markup: 0 });
  const [preview, setPreview] = useState<any>(null);
  const [previewForm, setPreviewForm] = useState({ price: '500', origin: 'LHR', destination: 'DXB', airlineCode: 'EK' });
  const [snapshots, setSnapshots] = useState<any[]>([]);
  const [showSnapshots, setShowSnapshots] = useState(false);

  const fetchConfig = useCallback(async () => {
    const data = await api('/commission');
    setConfig(data);
    if (data?.flatMarkup !== undefined) setEditFlatMarkup(data.flatMarkup);
  }, [api]);

  const fetchSnapshots = useCallback(async () => {
    const data = await api('/commission/snapshots?configType=commission');
    setSnapshots(Array.isArray(data) ? data : []);
  }, [api]);

  useEffect(() => { fetchConfig(); }, [fetchConfig]);

  async function saveFlatMarkup() {
    const res = await api('/commission', { method: 'PUT', body: JSON.stringify({ flatMarkup: editFlatMarkup }) });
    if (res.success) { fetchConfig(); saveSnapshot('Updated flat markup'); }
  }

  async function saveSnapshot(description: string) {
    await api('/commission/snapshots', { method: 'POST', body: JSON.stringify({ configType: 'commission', snapshot: config, description }) });
  }

  async function addRoute() {
    if (!newRoute.origin || !newRoute.destination || !newRoute.markup) return;
    const updated = { ...config, routeMarkups: [...(config.routeMarkups || []), newRoute] };
    await api('/commission', { method: 'PUT', body: JSON.stringify(updated) });
    setNewRoute({ origin: '', destination: '', markup: 0 });
    fetchConfig(); saveSnapshot(`Added route ${newRoute.origin}→${newRoute.destination}`);
  }

  async function removeRoute(idx: number) {
    const updated = { ...config, routeMarkups: config.routeMarkups.filter((_: any, i: number) => i !== idx) };
    await api('/commission', { method: 'PUT', body: JSON.stringify(updated) });
    fetchConfig(); saveSnapshot('Removed route markup');
  }

  async function addCarrier() {
    if (!newCarrier.carrier || !newCarrier.markup) return;
    const updated = { ...config, carrierMarkups: [...(config.carrierMarkups || []), newCarrier] };
    await api('/commission', { method: 'PUT', body: JSON.stringify(updated) });
    setNewCarrier({ carrier: '', markup: 0 });
    fetchConfig(); saveSnapshot(`Added carrier ${newCarrier.carrier}`);
  }

  async function removeCarrier(idx: number) {
    const updated = { ...config, carrierMarkups: config.carrierMarkups.filter((_: any, i: number) => i !== idx) };
    await api('/commission', { method: 'PUT', body: JSON.stringify(updated) });
    fetchConfig(); saveSnapshot('Removed carrier markup');
  }

  async function runPreview() {
    const token = sessionStorage.getItem('admin_token') || '';
    const BASE = (import.meta.env && import.meta.env.VITE_API_BASE) || '';
    const res = await fetch(`${BASE}/api/admin/commission/preview`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify(previewForm),
    });
    const data = await res.json();
    if (data.success) setPreview(data.breakdown);
  }

  if (!config) return <div className="flex items-center justify-center h-64"><div className="w-8 h-8 border-2 border-navy-800 border-t-transparent rounded-full animate-spin" /></div>;

  return (
    <div className="space-y-5 animate-in">
      <div className="flex items-center justify-between pb-3 border-b border-slate-200/50">
        <div>
          <h2 className="text-xl font-heading font-bold text-navy-800">Commission Engine</h2>
          <p className="text-xs text-slate-500 mt-0.5">Multi-tiered markup configuration with revision history</p>
        </div>
        <div className="flex gap-2">
          <button onClick={() => saveSnapshot('Manual snapshot')} className="glass-card rounded-xl px-3 py-2 text-xs font-bold text-navy-700 flex items-center gap-1.5">
            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7H5a2 2 0 00-2 2v9a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-3m-1 4l-3 3m0 0l-3-3m3 3V4" /></svg>
            Snapshot
          </button>
          <button onClick={() => { setShowSnapshots(!showSnapshots); if (!showSnapshots) fetchSnapshots(); }}
            className={`rounded-xl px-3 py-2 text-xs font-bold transition-all flex items-center gap-1.5 ${showSnapshots ? 'bg-navy-800 text-white shadow-sm' : 'glass-card text-navy-700'}`}>
            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
            History
          </button>
        </div>
      </div>

      {/* Revision History Panel */}
      {showSnapshots && (
        <div className="glass-card rounded-2xl p-4 border-l-4 border-navy-800">
          <h3 className="text-xs font-heading font-bold text-navy-800 mb-3">Config Revision History</h3>
          <div className="space-y-2 max-h-60 overflow-y-auto no-scrollbar">
            {snapshots.map((s: any) => (
              <div key={s.id} className="flex items-center gap-3 text-[11px] py-2 px-3 rounded-lg hover:bg-slate-50/50 transition-colors border-b border-slate-100/50 last:border-0">
                <div className="w-2 h-2 rounded-full bg-navy-400 shrink-0" />
                <span className="text-slate-500 w-28 shrink-0">{new Date(s.timestamp).toLocaleString()}</span>
                <span className="font-semibold text-navy-700">{s.actor}</span>
                <span className="text-slate-500">{s.description}</span>
              </div>
            ))}
            {snapshots.length === 0 && <p className="text-xs text-slate-400 text-center py-4">No snapshots yet</p>}
          </div>
        </div>
      )}

      {/* Flat Markup */}
      <div className="glass-card rounded-2xl p-5">
        <h3 className="text-xs font-heading font-bold text-navy-800 mb-3 uppercase tracking-wider">Flat Service Fee</h3>
        <div className="flex items-center gap-3">
          <span className="text-sm font-medium text-slate-500">$</span>
          <input type="number" value={editFlatMarkup} onChange={e => setEditFlatMarkup(Number(e.target.value))}
            className="w-28 glass-input rounded-xl px-3 py-2 text-sm text-navy-800 focus:outline-none font-bold" min="0" step="1" />
          <span className="text-[10px] text-slate-400">per booking</span>
          <button onClick={saveFlatMarkup} className="bg-navy-800 text-white text-[10px] font-bold px-3 py-2 rounded-xl hover:bg-navy-700 transition-colors">Save</button>
        </div>
      </div>

      {/* Route Markups */}
      <div className="glass-card rounded-2xl p-5">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-xs font-heading font-bold text-navy-800 uppercase tracking-wider">Route-Based Markups</h3>
        </div>
        <table className="w-full mb-3">
          <thead>
            <tr className="border-b border-slate-200/50 text-left">
              <th className="text-[10px] text-slate-500 font-bold uppercase tracking-wider px-2 py-2">Origin</th>
              <th className="text-[10px] text-slate-500 font-bold uppercase tracking-wider px-2 py-2">Destination</th>
              <th className="text-[10px] text-slate-500 font-bold uppercase tracking-wider px-2 py-2">Markup</th>
              <th className="px-2 py-2"></th>
            </tr>
          </thead>
          <tbody>
            {(config.routeMarkups || []).map((r: any, i: number) => (
              <tr key={i} className="border-b border-slate-100/50">
                <td className="px-2 py-2 text-xs font-semibold text-navy-700">{r.origin}</td>
                <td className="px-2 py-2 text-xs font-semibold text-navy-700">{r.destination}</td>
                <td className="px-2 py-2 text-xs font-bold text-emerald-600">${r.markup}</td>
                <td className="px-2 py-2 text-right">
                  <button onClick={() => removeRoute(i)} className="text-[10px] text-red-500 hover:text-red-700 font-semibold">Remove</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="flex items-center gap-2 pt-2 border-t border-slate-200/50">
          <input placeholder="Origin" value={newRoute.origin} onChange={e => setNewRoute({ ...newRoute, origin: e.target.value.toUpperCase() })}
            className="glass-input rounded-xl px-2.5 py-2 text-[11px] w-20 font-medium focus:outline-none" />
          <input placeholder="Dest" value={newRoute.destination} onChange={e => setNewRoute({ ...newRoute, destination: e.target.value.toUpperCase() })}
            className="glass-input rounded-xl px-2.5 py-2 text-[11px] w-20 font-medium focus:outline-none" />
          <input placeholder="$" type="number" value={newRoute.markup || ''} onChange={e => setNewRoute({ ...newRoute, markup: Number(e.target.value) })}
            className="glass-input rounded-xl px-2.5 py-2 text-[11px] w-16 font-medium focus:outline-none" />
          <button onClick={addRoute} className="bg-navy-800 text-white text-[10px] font-bold px-3 py-2 rounded-xl hover:bg-navy-700 transition-colors">Add Route</button>
        </div>
      </div>

      {/* Carrier Markups */}
      <div className="glass-card rounded-2xl p-5">
        <h3 className="text-xs font-heading font-bold text-navy-800 mb-3 uppercase tracking-wider">Carrier-Based Markups</h3>
        <table className="w-full mb-3">
          <thead>
            <tr className="border-b border-slate-200/50 text-left">
              <th className="text-[10px] text-slate-500 font-bold uppercase tracking-wider px-2 py-2">Carrier</th>
              <th className="text-[10px] text-slate-500 font-bold uppercase tracking-wider px-2 py-2">Markup</th>
              <th className="px-2 py-2"></th>
            </tr>
          </thead>
          <tbody>
            {(config.carrierMarkups || []).map((c: any, i: number) => (
              <tr key={i} className="border-b border-slate-100/50">
                <td className="px-2 py-2 text-xs font-semibold text-navy-700">{c.carrier}</td>
                <td className="px-2 py-2 text-xs font-bold text-emerald-600">${c.markup}</td>
                <td className="px-2 py-2 text-right">
                  <button onClick={() => removeCarrier(i)} className="text-[10px] text-red-500 hover:text-red-700 font-semibold">Remove</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="flex items-center gap-2 pt-2 border-t border-slate-200/50">
          <input placeholder="Carrier (EK)" value={newCarrier.carrier} onChange={e => setNewCarrier({ ...newCarrier, carrier: e.target.value.toUpperCase() })}
            className="glass-input rounded-xl px-2.5 py-2 text-[11px] w-24 font-medium focus:outline-none" />
          <input placeholder="$" type="number" value={newCarrier.markup || ''} onChange={e => setNewCarrier({ ...newCarrier, markup: Number(e.target.value) })}
            className="glass-input rounded-xl px-2.5 py-2 text-[11px] w-16 font-medium focus:outline-none" />
          <button onClick={addCarrier} className="bg-navy-800 text-white text-[10px] font-bold px-3 py-2 rounded-xl hover:bg-navy-700 transition-colors">Add Carrier</button>
        </div>
      </div>

      {/* External API toggle */}
      <div className="glass-card rounded-2xl p-5">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-xs font-heading font-bold text-navy-800">External API Fee Tool</h3>
            <p className="text-[10px] text-slate-500 mt-0.5">Simulates an external fee calculation service ($2-$5 per booking)</p>
          </div>
          <button onClick={async () => {
            const updated = { ...config, externalApiEnabled: !config.externalApiEnabled };
            await api('/commission', { method: 'PUT', body: JSON.stringify(updated) });
            fetchConfig(); saveSnapshot('Toggled external API fee');
          }}
            className={`relative w-11 h-5.5 rounded-full transition-all duration-300 shadow-inner ${config.externalApiEnabled ? 'bg-emerald-500' : 'bg-slate-300'}`}>
            <div className={`absolute top-0.5 w-4.5 h-4.5 bg-white rounded-full shadow-sm transition-all duration-300 ${config.externalApiEnabled ? 'left-[23px]' : 'left-0.5'}`} />
          </button>
        </div>
      </div>

      {/* Live Preview */}
      <div className="glass-card rounded-2xl p-5">
        <h3 className="text-xs font-heading font-bold text-navy-800 mb-3 uppercase tracking-wider">Live Preview Calculator</h3>
        <div className="grid grid-cols-5 gap-2 mb-3">
          <input placeholder="Price" value={previewForm.price} onChange={e => setPreviewForm({ ...previewForm, price: e.target.value })}
            className="glass-input rounded-xl px-3 py-2 text-[11px] font-medium focus:outline-none" />
          <input placeholder="Origin" value={previewForm.origin} onChange={e => setPreviewForm({ ...previewForm, origin: e.target.value.toUpperCase() })}
            className="glass-input rounded-xl px-3 py-2 text-[11px] font-medium focus:outline-none" />
          <input placeholder="Dest" value={previewForm.destination} onChange={e => setPreviewForm({ ...previewForm, destination: e.target.value.toUpperCase() })}
            className="glass-input rounded-xl px-3 py-2 text-[11px] font-medium focus:outline-none" />
          <input placeholder="Carrier" value={previewForm.airlineCode} onChange={e => setPreviewForm({ ...previewForm, airlineCode: e.target.value.toUpperCase() })}
            className="glass-input rounded-xl px-3 py-2 text-[11px] font-medium focus:outline-none" />
          <button onClick={runPreview} className="bg-navy-800 text-white text-[10px] font-bold px-3 py-2 rounded-xl hover:bg-navy-700 transition-colors">Preview</button>
        </div>
        {preview && (
          <div className="bg-slate-50/50 rounded-xl p-4 space-y-1.5 text-xs">
            <div className="flex justify-between py-1"><span className="text-slate-500">Base Price</span><span className="font-bold text-navy-800">${preview.basePrice}</span></div>
            <div className="flex justify-between py-1"><span className="text-slate-500">Flat Markup</span><span className="font-bold text-amber-600">+${preview.flatMarkup}</span></div>
            <div className="flex justify-between py-1"><span className="text-slate-500">Route Markup</span><span className="font-bold text-amber-600">+${preview.routeMarkup}</span></div>
            <div className="flex justify-between py-1"><span className="text-slate-500">Carrier Markup</span><span className="font-bold text-amber-600">+${preview.carrierMarkup}</span></div>
            <div className="flex justify-between py-1"><span className="text-slate-500">External Fee</span><span className="font-bold text-amber-600">+${preview.externalFee}</span></div>
            <div className="flex justify-between pt-2 border-t border-slate-200"><span className="font-bold text-navy-800">Final Price</span><span className="font-black text-base text-emerald-600">${preview.finalPrice}</span></div>
          </div>
        )}
      </div>
    </div>
  );
}
