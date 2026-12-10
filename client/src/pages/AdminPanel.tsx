import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import AdminSidebar, { type TabId } from '../components/admin/AdminSidebar';
import AdminAnalytics from '../components/admin/AdminAnalytics';
import AdminLatencyDesk from '../components/admin/AdminLatencyDesk';
import AdminQueueDesk from '../components/admin/AdminQueueDesk';
import AdminCommissionDesk from '../components/admin/AdminCommissionDesk';
import AdminSurgeDesk from '../components/admin/AdminSurgeDesk';
import AdminTopPicksDesk from '../components/admin/AdminTopPicksDesk';
import AdminFlagsDesk from '../components/admin/AdminFlagsDesk';
import AdminSystemLogs from '../components/admin/AdminSystemLogs';
import AdminAuditLogsDesk from '../components/admin/AdminAuditLogsDesk';
import AdminRefundDesk from '../components/admin/AdminRefundDesk';

const BASE = (import.meta.env && import.meta.env.VITE_API_BASE) || '';

interface Analytics {
  totalBookings: number;
  totalRevenue: number;
  activeAlerts: number;
  loyaltyMembers: number;
  monthlyBookings: number[];
  topRoutes: { route: string; count: number }[];
  revenueByMonth: number[];
}
interface TopPick { id: string; destination: string; image: string; type: string; dates: string; price: string; airline: string; priority: number; enabled: boolean; updatedAt: string; }
interface Flag { key: string; description: string; enabled: boolean; updatedAt: string; updatedBy: string; }
interface LogEntry { id: string; timestamp: string; actor: string; action: string; target: string; details: string; level: string; }

export default function AdminPanel() {
  const navigate = useNavigate();
  const [authed, setAuthed] = useState(false);
  const [authChecking, setAuthChecking] = useState(true);
  const [adminUser, setAdminUser] = useState('');
  const [loginForm, setLoginForm] = useState({ username: '', password: '' });
  const [loginError, setLoginError] = useState('');
  const [loginLoading, setLoginLoading] = useState(false);

  function api(path: string, opts?: RequestInit) {
    const token = sessionStorage.getItem('admin_token') || '';
    return fetch(`${BASE}/api/admin${path}`, {
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      ...opts,
    }).then(r => {
      if (r.status === 401) { sessionStorage.removeItem('admin_token'); setAuthed(false); }
      return r.json();
    });
  }

  useEffect(() => {
    const token = sessionStorage.getItem('admin_token');
    if (!token) { setAuthChecking(false); return; }
    fetch(`${BASE}/api/admin/auth/verify`, { headers: { Authorization: `Bearer ${token}` } })
      .then(r => r.json())
      .then(d => { if (d.valid) { setAuthed(true); setAdminUser(d.username); } else sessionStorage.removeItem('admin_token'); })
      .catch(() => sessionStorage.removeItem('admin_token'))
      .finally(() => setAuthChecking(false));
  }, []);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault(); setLoginLoading(true); setLoginError('');
    try {
      const res = await fetch(`${BASE}/api/admin/auth/login`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(loginForm),
      });
      const data = await res.json();
      if (data.success) {
        sessionStorage.setItem('admin_token', data.token);
        setAdminUser(data.username); setAuthed(true);
      } else { setLoginError(data.message || 'Login failed'); }
    } catch { setLoginError('Network error'); }
    setLoginLoading(false);
  }

  async function handleLogout() {
    const token = sessionStorage.getItem('admin_token');
    if (token) fetch(`${BASE}/api/admin/auth/logout`, { method: 'POST', headers: { Authorization: `Bearer ${token}` } }).catch(() => {});
    sessionStorage.removeItem('admin_token');
    setAuthed(false); setAdminUser('');
  }

  const [tab, setTab] = useState<TabId>('dashboard');
  const [analytics, setAnalytics] = useState<Analytics | null>(null);
  const [picks, setPicks] = useState<TopPick[]>([]);
  const [flags, setFlags] = useState<Flag[]>([]);
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [logTotal, setLogTotal] = useState(0);
  const [logSearch, setLogSearch] = useState('');
  const [loading, setLoading] = useState(true);

  const fetchAll = useCallback(async () => {
    if (!authed) return;
    setLoading(true);
    try {
      const [a, p, f, l] = await Promise.all([
        api('/analytics'), api('/top-picks'), api('/flags'),
        api(`/logs?limit=100&search=${encodeURIComponent(logSearch)}`),
      ]);
      setAnalytics(a); setPicks(Array.isArray(p) ? p : []);
      setFlags(Array.isArray(f) ? f : []);
      setLogs(l.logs || []); setLogTotal(l.total || 0);
    } catch { /* silent */ }
    setLoading(false);
  }, [logSearch, authed]);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  if (authChecking) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-slate-100 flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-navy-800 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!authed) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6 relative overflow-hidden">
        {/* Background Image with Light Overlay */}
        <div className="absolute inset-0 z-0">
          <img 
            src="https://images.unsplash.com/photo-1436491865332-7a61a109cc05?auto=format&fit=crop&q=90&w=2560" 
            alt="Background" 
            className="w-full h-full object-cover opacity-10 scale-105 select-none pointer-events-none filter blur-[1px]" 
          />
          <div className="absolute inset-0 bg-gradient-to-br from-white/95 via-slate-50/90 to-emerald-50/95" />
          
          {/* Decorative radial gradients for glowing glass effect */}
          <div className="absolute top-1/4 left-1/4 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] rounded-full bg-emerald-500/5 blur-[100px] pointer-events-none" />
          <div className="absolute bottom-1/4 right-1/4 translate-x-1/2 translate-y-1/2 w-[500px] h-[500px] rounded-full bg-[#D4AF37]/10 blur-[120px] pointer-events-none" />
        </div>

        <div className="w-full max-w-md relative z-10">
          <div className="text-center mb-8">
            <div className="h-24 mx-auto mb-4 flex items-center justify-center rounded-2xl bg-[#022C22] px-6 py-3 shadow-lg border border-[#D4AF37]/30 w-fit">
              <img src="/arabia-beyond-logo.png" alt="Arabia Beyond" className="h-16 w-auto object-contain" />
            </div>
            <h1 className="text-3xl font-heading font-extrabold text-navy-800 mb-2 tracking-tight">Admin Portal</h1>
            <p className="text-xs text-slate-500 font-bold uppercase tracking-widest">Arabia Beyond Control Center</p>
          </div>

          <form onSubmit={handleLogin} className="glass-panel rounded-3xl p-8 border border-white/80 shadow-2xl backdrop-blur-xl">
            <div className="space-y-6 mb-8">
              <div>
                <label className="text-[10px] text-slate-500 mb-2 block font-semibold uppercase tracking-wider">Username</label>
                <input type="text" value={loginForm.username} onChange={e => setLoginForm({ ...loginForm, username: e.target.value })} autoFocus
                  placeholder="Enter admin username" autoComplete="username"
                  className="w-full glass-input rounded-xl px-4 py-3.5 text-xs text-navy-800 placeholder-slate-400 focus:outline-none transition-all font-medium" />
              </div>
              <div>
                <label className="text-[10px] text-slate-500 mb-2 block font-semibold uppercase tracking-wider">Password</label>
                <input type="password" value={loginForm.password} onChange={e => setLoginForm({ ...loginForm, password: e.target.value })}
                  placeholder="Enter admin password" autoComplete="current-password"
                  className="w-full glass-input rounded-xl px-4 py-3.5 text-xs text-navy-800 placeholder-slate-400 focus:outline-none transition-all font-medium" />
              </div>
            </div>

            {loginError && (
              <div className="bg-red-50 border border-red-200 rounded-xl px-4 py-3 mb-6 text-xs text-red-600 flex items-center gap-2 font-medium">
                <svg className="w-4 h-4 shrink-0 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                {loginError}
              </div>
            )}

            <button type="submit" disabled={loginLoading || !loginForm.username || !loginForm.password}
              className="w-full bg-navy-800 hover:bg-navy-700 active:scale-[0.98] text-white text-sm font-bold py-4 rounded-xl transition-all disabled:opacity-50 shadow-lg shadow-navy-800/20 uppercase tracking-wide font-heading"
            >{loginLoading ? 'Authenticating...' : 'Secure Sign In'}</button>

            <button type="button" onClick={() => navigate('/')} className="w-full mt-4 text-xs text-slate-400 hover:text-slate-600 font-medium transition-colors py-2 flex items-center justify-center gap-2">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" /></svg>
              Return to Website
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50/50 text-navy-800 selection:bg-amber-400/30 selection:text-navy-800 relative overflow-hidden">
      {/* Background blobs for premium mesh gradient effect */}
      <div className="absolute top-0 right-0 w-[600px] h-[600px] bg-gradient-to-br from-emerald-400/10 to-teal-500/10 rounded-full blur-[120px] -z-10 translate-x-1/3 -translate-y-1/3 pointer-events-none" />
      <div className="absolute bottom-0 left-0 w-[800px] h-[800px] bg-gradient-to-tr from-[#D4AF37]/10 to-amber-500/5 rounded-full blur-[160px] -z-10 -translate-x-1/4 translate-y-1/4 pointer-events-none" />
      <div className="absolute top-1/2 left-1/3 w-[500px] h-[500px] bg-gradient-to-br from-emerald-500/5 to-[#D4AF37]/5 rounded-full blur-[140px] -z-10 pointer-events-none" />

      <header className="glass-panel border-b border-white/20 sticky top-0 z-40 shadow-sm">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-5">
            <button onClick={() => navigate('/')} className="w-8 h-8 flex items-center justify-center rounded-lg bg-white/50 text-slate-400 hover:text-navy-800 hover:bg-white/80 transition-colors">
              <svg className="w-4 h-4 ml-[-2px]" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" /></svg>
            </button>
            <h1 className="text-lg font-heading font-bold text-navy-800 flex items-center gap-3">
              <span className="inline-flex items-center px-2.5 py-1 rounded-lg bg-[#022C22] border border-[#D4AF37]/30">
                <img src="/arabia-beyond-logo.png" alt="Arabia Beyond" className="h-7 w-auto object-contain" />
              </span>
              <span className="text-slate-300 font-sans font-normal">|</span> <span className="text-slate-500 font-sans text-xs font-medium">Admin</span>
            </h1>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-[9px] font-bold text-emerald-700 bg-emerald-50 px-2 py-1 rounded-md border border-emerald-200">PROD</span>
            <div className="h-4 w-px bg-slate-200" />
            <span className="text-xs font-medium text-slate-600 flex items-center gap-2">
              <div className="w-6 h-6 rounded-full bg-navy-800 text-white flex items-center justify-center text-[10px] font-bold">
                {adminUser.charAt(0).toUpperCase()}
              </div>
              {adminUser}
            </span>
            <button onClick={handleLogout}
              className="text-[10px] text-slate-500 hover:text-red-600 transition-colors font-medium underline underline-offset-4 decoration-slate-200 hover:decoration-red-200">
              Sign Out
            </button>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-6 py-6 flex gap-6">
        <AdminSidebar activeTab={tab} onTabChange={setTab} adminUser={adminUser} onLogout={handleLogout} />

        <main className="flex-1 min-w-0">
          {loading && !analytics && tab === 'dashboard' ? (
            <div className="flex items-center justify-center h-64">
              <div className="w-8 h-8 border-2 border-navy-800 border-t-transparent rounded-full animate-spin" />
            </div>
          ) : (
            <>
              {tab === 'dashboard' && analytics && <AdminAnalytics analytics={analytics} />}
              {tab === 'top-picks' && <AdminTopPicksDesk picks={picks} onRefresh={fetchAll} api={api} />}
              {tab === 'flags' && <AdminFlagsDesk flags={flags} onRefresh={fetchAll} api={api} />}
              {tab === 'queue' && <AdminQueueDesk api={api} />}
              {tab === 'commission' && <AdminCommissionDesk api={api} />}
              {tab === 'latency' && <AdminLatencyDesk api={api} />}
              {tab === 'surge' && <AdminSurgeDesk api={api} />}
              {tab === 'system-logs' && <AdminSystemLogs api={api} />}
              {tab === 'soap-logs' && <AdminSystemLogs api={api} />}
              {tab === 'logs' && (
                <AdminAuditLogsDesk
                  logs={logs} logTotal={logTotal}
                  onRefresh={fetchAll}
                  logSearch={logSearch} onSearchChange={setLogSearch}
                />
              )}
              {tab === 'refund' && <AdminRefundDesk api={api} />}
            </>
          )}
        </main>
      </div>
    </div>
  );
}
