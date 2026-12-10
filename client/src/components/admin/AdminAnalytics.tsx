interface Analytics {
  totalBookings: number;
  totalRevenue: number;
  activeAlerts: number;
  loyaltyMembers: number;
  monthlyBookings: number[];
  topRoutes: { route: string; count: number }[];
  revenueByMonth: number[];
}

interface Props {
  analytics: Analytics;
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function StatCard({ label, value, icon, color }: { label: string; value: string | number; icon: string; color: string }) {
  return (
    <div className="glass-card rounded-2xl p-5 relative overflow-hidden">
      <div className={`absolute top-0 right-0 w-24 h-24 bg-gradient-to-br ${color} opacity-[0.07] rounded-bl-[100px]`} />
      <div className="absolute top-4 right-4 text-xl opacity-70">{icon}</div>
      <div className="text-[11px] text-slate-500 font-semibold mb-1 uppercase tracking-wider">{label}</div>
      <div className="text-2xl font-heading font-bold text-navy-800 tracking-tight">{value}</div>
    </div>
  );
}

function MiniBarChart({ data, label, format }: { data: number[]; label: string; format?: (v: number) => string }) {
  const max = Math.max(...data, 1);
  return (
    <div className="glass-card rounded-2xl p-5">
      <div className="text-sm font-heading font-bold text-navy-800 mb-4">{label}</div>
      <div className="flex items-end gap-1.5 h-32">
        {data.map((v, i) => (
          <div key={i} className="flex-1 flex flex-col items-center gap-1">
            <div
              className="w-full bg-gradient-to-t from-navy-800/70 to-navy-600/50 hover:to-navy-500 transition-all duration-300 rounded-t-md cursor-pointer"
              style={{ height: `${(v / max) * 100}%`, minHeight: v > 0 ? 4 : 0 }}
            />
            <span className="text-[9px] text-slate-400 font-medium">{MONTHS[i]}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function AdminAnalytics({ analytics }: Props) {
  if (!analytics) return null;

  return (
    <div className="space-y-5 animate-in">
      <div className="pb-3 border-b border-slate-200/50">
        <h2 className="text-xl font-heading font-bold text-navy-800">Executive Dashboard</h2>
        <p className="text-xs text-slate-500 mt-0.5">Real-time platform metrics and activity</p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatCard label="Total Bookings" value={analytics.totalBookings.toLocaleString()} icon="✈️" color="from-emerald-500 to-emerald-700" />
        <StatCard label="Revenue" value={`SAR ${analytics.totalRevenue.toLocaleString()}`} icon="💰" color="from-amber-400 to-amber-600" />
        <StatCard label="Active Alerts" value={analytics.activeAlerts} icon="🔔" color="from-amber-400 to-amber-600" />
        <StatCard label="Loyalty Members" value={analytics.loyaltyMembers} icon="👥" color="from-emerald-600 to-emerald-800" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
        <MiniBarChart data={analytics.monthlyBookings} label="Monthly Bookings" />
        <MiniBarChart data={analytics.revenueByMonth} label="Revenue by Month (SAR)" />
      </div>

      {/* Top Routes */}
      <div className="glass-card rounded-2xl p-5">
        <div className="text-sm font-heading font-bold text-navy-800 mb-4">Top Routes</div>
        <div className="space-y-2.5">
          {analytics.topRoutes.map((r, i) => (
            <div key={i} className="flex items-center gap-4">
              <span className="text-[10px] text-slate-400 font-bold w-4">{i + 1}</span>
              <span className="text-xs font-semibold text-navy-700 flex-1">{r.route}</span>
              <div className="flex-1 h-2 bg-slate-200/50 rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-navy-700 to-navy-500 rounded-full transition-all duration-500"
                  style={{ width: `${(r.count / Math.max(...analytics.topRoutes.map(x => x.count))) * 100}%` }}
                />
              </div>
              <span className="text-[10px] text-slate-500 font-medium w-12 text-right">{r.count}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
