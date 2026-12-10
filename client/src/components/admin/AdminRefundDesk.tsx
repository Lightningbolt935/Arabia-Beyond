import { useState, useEffect, useCallback } from 'react';

interface RefundRequest {
  refundId: string;
  orderId: string;
  reason: string;
  amount: number;
  currency: string;
  initiatedBy: string;
  timestamp: string;
  status: 'pending' | 'approved' | 'rejected' | 'completed';
  processedAt?: string;
}

interface Props {
  api: (path: string, opts?: RequestInit) => Promise<any>;
}

export default function AdminRefundDesk({ api }: Props) {
  const [tab, setTab] = useState<'passenger' | 'cancel' | 'refund'>('refund');
  const [editForm, setEditForm] = useState({ orderId: '', firstName: '', lastName: '' });
  const [cancelForm, setCancelForm] = useState({ orderId: '', reason: '' });
  const [refundForm, setRefundForm] = useState({ orderId: '', amount: 0, currency: 'SAR', reason: '' });
  const [refunds, setRefunds] = useState<RefundRequest[]>([]);
  const [result, setResult] = useState<{ success: boolean; message: string } | null>(null);
  const [loading, setLoading] = useState(false);

  const fetchRefunds = useCallback(async () => {
    const data = await api('/refund/requests');
    setRefunds(Array.isArray(data) ? data : []);
  }, [api]);

  useEffect(() => { fetchRefunds(); }, [fetchRefunds]);

  async function handleEditPassenger(e: React.FormEvent) {
    e.preventDefault(); setLoading(true); setResult(null);
    try {
      const res = await api('/refund/edit-passenger', { method: 'POST', body: JSON.stringify(editForm) });
      setResult({ success: res.success, message: res.success ? `Passenger name updated` : res.error || 'Failed' });
      if (res.success) setEditForm({ orderId: '', firstName: '', lastName: '' });
    } catch { setResult({ success: false, message: 'Network error' }); }
    setLoading(false);
  }

  async function handleCancelBooking(e: React.FormEvent) {
    e.preventDefault(); setLoading(true); setResult(null);
    try {
      const res = await api('/refund/cancel', { method: 'POST', body: JSON.stringify(cancelForm) });
      setResult({ success: res.success, message: res.success ? `Booking cancelled` : res.error || 'Failed' });
      if (res.success) setCancelForm({ orderId: '', reason: '' });
    } catch { setResult({ success: false, message: 'Network error' }); }
    setLoading(false);
  }

  async function handleProcessRefund(e: React.FormEvent) {
    e.preventDefault(); setLoading(true); setResult(null);
    try {
      const res = await api('/refund/process', { method: 'POST', body: JSON.stringify(refundForm) });
      setResult({ success: true, message: `Refund ${res.refundId} initiated — ${refundForm.currency}${refundForm.amount}` });
      setRefundForm({ orderId: '', amount: 0, currency: 'SAR', reason: '' });
      fetchRefunds();
    } catch { setResult({ success: false, message: 'Network error' }); }
    setLoading(false);
  }

  async function updateRefundStatus(refundId: string, status: string) {
    await api(`/refund/requests/${refundId}/status`, { method: 'PATCH', body: JSON.stringify({ status }) });
    fetchRefunds();
  }

  const statusColors: Record<string, string> = {
    pending: 'bg-amber-50 text-amber-700 border-amber-200',
    approved: 'bg-blue-50 text-blue-700 border-blue-200',
    rejected: 'bg-red-50 text-red-700 border-red-200',
    completed: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  };

  return (
    <div className="space-y-5 animate-in">
      <div className="pb-3 border-b border-slate-200/50">
        <h2 className="text-xl font-heading font-bold text-navy-800">Customer & Refund Desk</h2>
        <p className="text-xs text-slate-500 mt-0.5">Passenger name edits, booking cancellations, and refund processing</p>
      </div>

      {/* Tab bar */}
      <div className="flex gap-2">
        {[
          { id: 'passenger', label: 'Passenger Edit', icon: '✏️' },
          { id: 'cancel', label: 'Cancel Booking', icon: '🚫' },
          { id: 'refund', label: 'Process Refund', icon: '💰' },
        ].map(t => (
          <button key={t.id} onClick={() => { setTab(t.id as any); setResult(null); }}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 ${
              tab === t.id ? 'bg-navy-800 text-white shadow-sm' : 'glass-card text-slate-500 hover:text-navy-700'
            }`}
          >{t.icon} {t.label}</button>
        ))}
      </div>

      {/* Result banner */}
      {result && (
        <div className={`rounded-xl px-4 py-3 text-xs font-medium flex items-center gap-2 ${
          result.success ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-red-50 text-red-700 border border-red-200'
        }`}>
          <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            {result.success
              ? <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
              : <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            }
          </svg>
          {result.message}
        </div>
      )}

      {/* Passenger Edit */}
      {tab === 'passenger' && (
        <div className="glass-card rounded-2xl p-5 max-w-lg">
          <h3 className="text-xs font-heading font-bold text-navy-800 mb-3 uppercase tracking-wider">Edit Passenger Name</h3>
          <form onSubmit={handleEditPassenger} className="space-y-3">
            <input placeholder="Order ID *" value={editForm.orderId} onChange={e => setEditForm({ ...editForm, orderId: e.target.value })}
              className="w-full glass-input rounded-xl px-4 py-2.5 text-xs font-medium focus:outline-none" required />
            <div className="grid grid-cols-2 gap-3">
              <input placeholder="New First Name *" value={editForm.firstName} onChange={e => setEditForm({ ...editForm, firstName: e.target.value })}
                className="glass-input rounded-xl px-4 py-2.5 text-xs font-medium focus:outline-none" required />
              <input placeholder="New Last Name" value={editForm.lastName} onChange={e => setEditForm({ ...editForm, lastName: e.target.value })}
                className="glass-input rounded-xl px-4 py-2.5 text-xs font-medium focus:outline-none" />
            </div>
            <button type="submit" disabled={loading || !editForm.orderId || !editForm.firstName}
              className="bg-navy-800 text-white text-xs font-bold px-5 py-2.5 rounded-xl hover:bg-navy-700 transition-colors disabled:opacity-50">
              {loading ? 'Processing...' : 'Update Passenger Name'}
            </button>
          </form>
        </div>
      )}

      {/* Cancel Booking */}
      {tab === 'cancel' && (
        <div className="glass-card rounded-2xl p-5 max-w-lg">
          <h3 className="text-xs font-heading font-bold text-navy-800 mb-3 uppercase tracking-wider">Cancel Booking</h3>
          <form onSubmit={handleCancelBooking} className="space-y-3">
            <input placeholder="Order ID *" value={cancelForm.orderId} onChange={e => setCancelForm({ ...cancelForm, orderId: e.target.value })}
              className="w-full glass-input rounded-xl px-4 py-2.5 text-xs font-medium focus:outline-none" required />
            <textarea placeholder="Cancellation reason" value={cancelForm.reason} onChange={e => setCancelForm({ ...cancelForm, reason: e.target.value })}
              className="w-full glass-input rounded-xl px-4 py-2.5 text-xs font-medium focus:outline-none min-h-[60px]" />
            <button type="submit" disabled={loading || !cancelForm.orderId}
              className="bg-red-600 text-white text-xs font-bold px-5 py-2.5 rounded-xl hover:bg-red-700 transition-colors disabled:opacity-50">
              {loading ? 'Processing...' : 'Cancel Booking'}
            </button>
          </form>
        </div>
      )}

      {/* Process Refund */}
      {tab === 'refund' && (
        <div className="space-y-5">
          <div className="glass-card rounded-2xl p-5 max-w-lg">
            <h3 className="text-xs font-heading font-bold text-navy-800 mb-3 uppercase tracking-wider">Initiate Refund</h3>
            <form onSubmit={handleProcessRefund} className="space-y-3">
              <input placeholder="Order ID *" value={refundForm.orderId} onChange={e => setRefundForm({ ...refundForm, orderId: e.target.value })}
                className="w-full glass-input rounded-xl px-4 py-2.5 text-xs font-medium focus:outline-none" required />
              <div className="grid grid-cols-3 gap-3">
                <input type="number" placeholder="Amount *" value={refundForm.amount || ''} onChange={e => setRefundForm({ ...refundForm, amount: Number(e.target.value) })}
                  className="glass-input rounded-xl px-4 py-2.5 text-xs font-medium focus:outline-none" required />
                <select value={refundForm.currency} onChange={e => setRefundForm({ ...refundForm, currency: e.target.value })}
                  className="glass-input rounded-xl px-4 py-2.5 text-xs font-medium focus:outline-none">
                  <option value="SAR">SAR</option>
                  <option value="AED">AED</option>
                  <option value="USD">USD</option>
                  <option value="GBP">GBP</option>
                  <option value="EUR">EUR</option>
                </select>
                <input placeholder="Reason" value={refundForm.reason} onChange={e => setRefundForm({ ...refundForm, reason: e.target.value })}
                  className="glass-input rounded-xl px-4 py-2.5 text-xs font-medium focus:outline-none" />
              </div>
              <button type="submit" disabled={loading || !refundForm.orderId || !refundForm.amount}
                className="bg-navy-800 text-white text-xs font-bold px-5 py-2.5 rounded-xl hover:bg-navy-700 transition-colors disabled:opacity-50">
                {loading ? 'Processing...' : 'Initiate Refund'}
              </button>
            </form>
          </div>

          {/* Refund Requests List */}
          <div className="glass-card rounded-2xl p-5">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-xs font-heading font-bold text-navy-800 uppercase tracking-wider">Refund Requests</h3>
              <button onClick={fetchRefunds} className="glass-card rounded-xl px-3 py-1.5 text-[10px] font-bold text-navy-700 flex items-center gap-1">
                <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" /></svg>
                Refresh
              </button>
            </div>
            <div className="space-y-2 max-h-80 overflow-y-auto no-scrollbar">
              {refunds.map(r => (
                <div key={r.refundId} className="flex items-center gap-4 text-[11px] py-3 px-3 rounded-xl bg-slate-50/30 border border-slate-200/30">
                  <code className="text-[10px] font-mono text-navy-600 bg-slate-100/50 px-2 py-0.5 rounded shrink-0">{r.refundId}</code>
                  <code className="text-[10px] font-mono text-slate-500 bg-slate-100/50 px-2 py-0.5 rounded shrink-0">{r.orderId.substring(0, 12)}...</code>
                  <span className="font-semibold text-navy-700 shrink-0">{r.currency}{r.amount}</span>
                  <span className={`text-[9px] font-bold uppercase px-2 py-0.5 rounded-md border ${statusColors[r.status] || ''}`}>{r.status}</span>
                  <span className="text-slate-400 flex-1 truncate">{r.reason}</span>
                  <span className="text-slate-400 text-[9px] shrink-0">{new Date(r.timestamp).toLocaleDateString()}</span>
                  {r.status === 'pending' && (
                    <div className="flex gap-1 shrink-0">
                      <button onClick={() => updateRefundStatus(r.refundId, 'approved')} className="text-[9px] font-bold text-emerald-600 bg-emerald-50 px-2 py-1 rounded-md hover:bg-emerald-100 transition-colors">Approve</button>
                      <button onClick={() => updateRefundStatus(r.refundId, 'rejected')} className="text-[9px] font-bold text-red-600 bg-red-50 px-2 py-1 rounded-md hover:bg-red-100 transition-colors">Reject</button>
                    </div>
                  )}
                  {r.status === 'approved' && (
                    <button onClick={() => updateRefundStatus(r.refundId, 'completed')} className="text-[9px] font-bold text-white bg-emerald-600 px-2 py-1 rounded-md hover:bg-emerald-700 transition-colors shrink-0">Complete</button>
                  )}
                </div>
              ))}
              {refunds.length === 0 && <div className="text-center text-slate-400 py-8 text-xs font-medium">No refund requests</div>}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
