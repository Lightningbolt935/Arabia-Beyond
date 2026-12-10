import { useNavigate } from 'react-router-dom';

export type TabId = 'dashboard' | 'top-picks' | 'flags' | 'logs' | 'queue' | 'commission' | 'latency' | 'surge' | 'system-logs' | 'soap-logs' | 'refund';

interface SidebarTab {
  id: TabId;
  label: string;
  icon: string;
  group: string;
}

const TABS: SidebarTab[] = [
  { id: 'dashboard', label: 'Dashboard', icon: '📊', group: 'Analytics' },
  { id: 'latency', label: 'GDS Latency', icon: '⚡', group: 'Analytics' },
  { id: 'queue', label: 'Ticket Queue', icon: '🎫', group: 'Operations' },
  { id: 'commission', label: 'Commission', icon: '💰', group: 'Operations' },
  { id: 'surge', label: 'Surge Pricing', icon: '📈', group: 'Operations' },
  { id: 'top-picks', label: 'Top Picks', icon: '⭐', group: 'Content' },
  { id: 'flags', label: 'Feature Flags', icon: '🚩', group: 'Content' },
  { id: 'system-logs', label: 'System Logs', icon: '📋', group: 'Monitoring' },
  { id: 'soap-logs', label: 'SOAP Logs', icon: '🔌', group: 'Monitoring' },
  { id: 'logs', label: 'Audit Logs', icon: '📜', group: 'Monitoring' },
  { id: 'refund', label: 'Refund Desk', icon: '🔄', group: 'Service' },
];

interface Props {
  activeTab: TabId;
  onTabChange: (tab: TabId) => void;
  adminUser: string;
  onLogout: () => void;
}

export default function AdminSidebar({ activeTab, onTabChange, adminUser, onLogout }: Props) {
  const navigate = useNavigate();
  const groups = [...new Set(TABS.map(t => t.group))];

  return (
    <aside className="w-60 shrink-0">
      <div className="sticky top-24 space-y-1 glass-panel rounded-2xl p-4">
        <div className="flex flex-col gap-2 px-3 py-3 mb-3 border-b border-slate-200/50">
          <button onClick={() => navigate('/')} className="flex items-center justify-start transition-all hover:scale-[1.02] duration-300">
            <img src="/arabia-beyond-logo.png" alt="Arabia Beyond" className="h-12 w-auto object-contain" />
          </button>
          <div className="text-[9px] text-slate-400 font-bold uppercase tracking-wider">Admin Workspace</div>
        </div>

        {groups.map(group => (
          <div key={group} className="mb-2">
            <div className="px-3 py-1.5 text-[9px] font-bold tracking-widest text-slate-400 uppercase">{group}</div>
            {TABS.filter(t => t.group === group).map(t => (
              <button
                key={t.id}
                onClick={() => onTabChange(t.id)}
                className={`w-full text-left px-3 py-2.5 rounded-xl flex items-center gap-3 text-sm font-medium transition-all mb-0.5 ${
                  activeTab === t.id
                    ? 'bg-navy-800 text-white shadow-md'
                    : 'text-slate-500 hover:text-navy-800 hover:bg-white/50'
                }`}
              >
                <span className={`text-base ${activeTab === t.id ? 'opacity-100' : 'opacity-60'}`}>{t.icon}</span>
                <span className="text-xs">{t.label}</span>
              </button>
            ))}
          </div>
        ))}

        <div className="pt-3 mt-3 border-t border-slate-200/50">
          <div className="flex items-center gap-2 px-3 py-2">
            <div className="w-6 h-6 rounded-full bg-navy-800 text-white flex items-center justify-center text-[10px] font-bold">
              {adminUser.charAt(0).toUpperCase()}
            </div>
            <span className="text-xs font-medium text-slate-600">{adminUser}</span>
          </div>
          <button
            onClick={onLogout}
            className="w-full text-left px-3 py-2 rounded-xl text-xs text-slate-500 hover:text-red-600 hover:bg-red-50/50 font-medium transition-colors flex items-center gap-2"
          >
            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" /></svg>
            Sign Out
          </button>
        </div>
      </div>
    </aside>
  );
}
