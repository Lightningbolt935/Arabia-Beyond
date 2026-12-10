import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Bell, Plane, Clock, AlertTriangle, CheckCircle, XCircle, Plus, Trash2 } from 'lucide-react';
import CustomDatePicker from '../components/CustomDatePicker';

const BASE = (import.meta.env && import.meta.env.VITE_API_BASE) || '';

interface Subscription {
    id: number;
    x_flight_number: string;
    x_departure_date: string;
    x_last_status: string;
    x_passenger_name: string;
    create_date: string;
}

interface FlightStatus {
    flightNumber: string;
    status: string;
    scheduledDeparture?: string;
    estimatedDeparture?: string;
    delayMinutes?: number;
    gate?: string;
    terminal?: string;
    lastChecked: string;
    details?: string;
}

const STATUS_CONFIG: Record<string, { color: string; bg: string; icon: any; label: string }> = {
    on_time: { color: 'text-emerald-400', bg: 'bg-emerald-500/20', icon: CheckCircle, label: 'On Time' },
    delayed: { color: 'text-amber-400', bg: 'bg-amber-500/20', icon: Clock, label: 'Delayed' },
    cancelled: { color: 'text-red-400', bg: 'bg-red-500/20', icon: XCircle, label: 'Cancelled' },
    scheduled: { color: 'text-blue-400', bg: 'bg-blue-500/20', icon: Plane, label: 'Scheduled' },
    diverted: { color: 'text-orange-400', bg: 'bg-orange-500/20', icon: AlertTriangle, label: 'Diverted' },
    unknown: { color: 'text-slate-400', bg: 'bg-slate-500/20', icon: AlertTriangle, label: 'Unknown' },
};

export default function FlightAlertsPage() {
    const [subscriptions, setSubscriptions] = useState<Subscription[]>([]);
    const [email, setEmail] = useState('');
    const [lookupEmail, setLookupEmail] = useState('');
    const [flightNumber, setFlightNumber] = useState('');
    const [departureDate, setDepartureDate] = useState('');
    const [passengerName, setPassengerName] = useState('');
    const [loading, setLoading] = useState(false);
    const [subscribing, setSubscribing] = useState(false);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');
    const [showForm, setShowForm] = useState(false);
    const [statusChecks, setStatusChecks] = useState<Record<string, FlightStatus>>({});
    const [checkingStatus, setCheckingStatus] = useState<string | null>(null);

    // Quick-check a flight status
    async function checkFlightStatus(fn: string) {
        setCheckingStatus(fn);
        try {
            const res = await fetch(`${BASE}/api/alerts/status/${encodeURIComponent(fn)}`);
            const data = await res.json();
            setStatusChecks(prev => ({ ...prev, [fn]: data }));
        } catch { /* ignore */ }
        setCheckingStatus(null);
    }

    // Load subscriptions
    async function loadSubscriptions() {
        if (!lookupEmail) return;
        setLoading(true);
        setError('');
        try {
            const res = await fetch(`${BASE}/api/alerts/subscriptions/${encodeURIComponent(lookupEmail)}`);
            if (!res.ok) {
                const errData = await res.json();
                throw new Error(errData.error || 'Failed to load');
            }
            const data = await res.json();
            setSubscriptions(data.subscriptions || []);
            // Auto-check status for each
            for (const sub of data.subscriptions || []) {
                checkFlightStatus(sub.x_flight_number);
            }
        } catch (err: any) {
            setError(err.message || 'Failed to load subscriptions');
        } finally {
            setLoading(false);
        }
    }

    function handleLookup() {
        if (!email.trim()) return;
        setLookupEmail(email.trim());
    }

    useEffect(() => {
        if (lookupEmail) loadSubscriptions();
    }, [lookupEmail]);

    // Subscribe to a new alert
    async function handleSubscribe(e: React.FormEvent) {
        e.preventDefault();
        if (!flightNumber.trim() || !departureDate) return;
        setSubscribing(true);
        setError('');
        setSuccess('');

        try {
            const res = await fetch(`${BASE}/api/alerts/subscribe`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    email: lookupEmail,
                    flightNumber: flightNumber.trim().toUpperCase(),
                    departureDate,
                    passengerName: passengerName.trim() || undefined,
                }),
            });

            if (!res.ok) {
                const errData = await res.json();
                throw new Error(errData.error || 'Failed to subscribe');
            }

            setSuccess(`Subscribed to alerts for ${flightNumber.toUpperCase()}`);
            setFlightNumber('');
            setDepartureDate('');
            setPassengerName('');
            setShowForm(false);
            loadSubscriptions();
        } catch (err: any) {
            setError(err.message || 'Failed to subscribe');
        } finally {
            setSubscribing(false);
        }
    }

    // Unsubscribe
    async function handleUnsubscribe(fn: string) {
        try {
            await fetch(`${BASE}/api/alerts/unsubscribe`, {
                method: 'DELETE',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email: lookupEmail, flightNumber: fn }),
            });
            loadSubscriptions();
        } catch { /* ignore */ }
    }

    return (
        <div className="min-h-screen bg-[#021A14] arabian-lattice text-[#FBF8F1] font-sans">
            {/* Header */}
            <div className="relative overflow-hidden border-b border-[#D4AF37]/15 bg-[#021A14]/80">
                <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-[#D4AF37]/15 via-transparent to-transparent" />
                <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 relative">
                    <Link to="/" className="inline-flex items-center gap-2 text-[#C7D6CF] hover:text-[#D4AF37] transition-colors mb-6 group">
                        <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
                        <span className="text-sm font-semibold">Back to Home</span>
                    </Link>

                    <div className="flex items-center gap-4 mb-2">
                        <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-[#D4AF37] to-[#B49022] flex items-center justify-center shadow-lg shadow-[#D4AF37]/25 border border-[#F3E5AB]/40">
                            <Bell className="w-6 h-6 text-[#021A14]" />
                        </div>
                        <div>
                            <h1 className="text-3xl sm:text-4xl font-display font-semibold tracking-tight text-[#FBF8F1]">
                                Flight Alerts & <span className="text-[#D4AF37] italic">Live Dispatch</span>
                            </h1>
                            <p className="text-[#C7D6CF]/80 text-sm mt-0.5">Real-time notifications for gate updates, delays, and schedule refinements</p>
                        </div>
                    </div>
                </div>
            </div>

            <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10 pb-16">
                {/* Email Lookup */}
                {!lookupEmail && (
                    <div className="editorial-card rounded-3xl p-8 mb-8 max-w-lg mx-auto">
                        <div className="text-center mb-6">
                            <div className="w-12 h-12 rounded-2xl bg-[#D4AF37]/15 border border-[#D4AF37]/30 flex items-center justify-center mx-auto mb-3">
                                <Bell className="w-6 h-6 text-[#D4AF37]" />
                            </div>
                            <h2 className="text-2xl font-display font-semibold text-[#FBF8F1] mb-1">Manage Your Alerts</h2>
                            <p className="text-[#C7D6CF]/75 text-sm">Enter your email to view and manage flight alerts</p>
                        </div>
                        <div className="flex flex-col sm:flex-row gap-3">
                            <input
                                type="email"
                                value={email}
                                onChange={e => setEmail(e.target.value)}
                                onKeyDown={e => e.key === 'Enter' && handleLookup()}
                                placeholder="your@email.com"
                                className="flex-1 bg-[#021A14] border border-[#D4AF37]/25 rounded-xl px-4 py-3 text-[#FBF8F1] placeholder-[#C7D6CF]/40 focus:outline-none focus:border-[#D4AF37] focus:ring-2 focus:ring-[#D4AF37]/20 transition-all"
                            />
                            <button
                                onClick={handleLookup}
                                className="px-6 py-3 bg-[#D4AF37] text-[#021A14] font-extrabold text-sm rounded-xl hover:bg-[#F3E5AB] transition-all shadow-lg shadow-[#D4AF37]/20"
                            >
                                Continue
                            </button>
                        </div>
                    </div>
                )}

                {/* Status Quick Check */}
                <div className="editorial-card rounded-3xl p-6 sm:p-8 mb-8">
                    <div className="flex items-center justify-between gap-4 mb-4">
                        <h3 className="text-xl font-display font-semibold text-[#FBF8F1]">Quick Flight Status Check</h3>
                        <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#D4AF37] bg-[#021A14] px-3 py-1 rounded-full border border-[#D4AF37]/25">Live Telemetry</span>
                    </div>
                    <div className="flex flex-wrap gap-3">
                        <input
                            type="text"
                            value={flightNumber}
                            onChange={e => setFlightNumber(e.target.value.toUpperCase())}
                            placeholder="e.g. SV113"
                            className="flex-1 min-w-[200px] max-w-xs bg-[#021A14] border border-[#D4AF37]/25 rounded-xl px-4 py-3 text-[#FBF8F1] placeholder-[#C7D6CF]/40 focus:outline-none focus:border-[#D4AF37] transition-all uppercase font-semibold tracking-wider"
                        />
                        <button
                            onClick={() => flightNumber && checkFlightStatus(flightNumber)}
                            disabled={!flightNumber || checkingStatus === flightNumber}
                            className="px-6 py-3 bg-[#D4AF37] text-[#021A14] font-extrabold text-sm rounded-xl hover:bg-[#F3E5AB] transition-all disabled:opacity-50 shadow-md shadow-[#D4AF37]/15"
                        >
                            {checkingStatus === flightNumber ? 'Checking...' : 'Check Status'}
                        </button>
                    </div>

                    {/* Display quick-check result */}
                    {flightNumber && statusChecks[flightNumber] && (
                        <div className="mt-5 p-4 bg-[#021A14] rounded-2xl border border-[#D4AF37]/20">
                            {(() => {
                                const st = statusChecks[flightNumber];
                                const cfg = STATUS_CONFIG[st.status] || STATUS_CONFIG.unknown;
                                const Icon = cfg.icon;
                                return (
                                    <div className="flex flex-wrap items-center gap-4">
                                        <div className={`w-12 h-12 rounded-xl ${cfg.bg} flex items-center justify-center`}>
                                            <Icon className={`w-6 h-6 ${cfg.color}`} />
                                        </div>
                                        <div className="flex-1 min-w-[180px]">
                                            <div className="flex items-center gap-2">
                                                <span className="text-[#FBF8F1] font-bold">{st.flightNumber}</span>
                                                <span className={`text-xs font-bold px-2.5 py-0.5 rounded-full ${cfg.bg} ${cfg.color}`}>{cfg.label}</span>
                                            </div>
                                            {st.delayMinutes && st.delayMinutes > 0 && (
                                                <p className="text-[#F3E5AB] text-sm mt-1">Delayed by {st.delayMinutes} minutes</p>
                                            )}
                                            {st.details && <p className="text-[#C7D6CF]/80 text-xs mt-1">{st.details}</p>}
                                        </div>
                                        <span className="text-[#C7D6CF]/60 text-xs">Checked: {new Date(st.lastChecked).toLocaleTimeString()}</span>
                                    </div>
                                );
                            })()}
                        </div>
                    )}
                </div>

                {/* Subscriptions List */}
                {lookupEmail && (
                    <>
                        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
                            <div>
                                <h3 className="text-2xl font-display font-semibold text-[#FBF8F1]">Your Alert Subscriptions</h3>
                                <p className="text-[#C7D6CF]/75 text-sm mt-0.5">for <span className="text-[#F3E5AB] font-semibold">{lookupEmail}</span></p>
                            </div>
                            <div className="flex items-center gap-2.5">
                                <button
                                    onClick={() => setShowForm(!showForm)}
                                    className="flex items-center gap-2 px-4 py-2.5 bg-[#D4AF37] text-[#021A14] text-sm font-extrabold rounded-xl hover:bg-[#F3E5AB] transition-all shadow-md"
                                >
                                    <Plus className="w-4 h-4" />
                                    Add Alert
                                </button>
                                <button
                                    onClick={() => { setLookupEmail(''); setSubscriptions([]); }}
                                    className="text-sm font-semibold text-[#C7D6CF] hover:text-[#D4AF37] transition-colors px-3 py-2 rounded-xl border border-[#D4AF37]/20 bg-[#03281E]"
                                >
                                    Switch ↗
                                </button>
                            </div>
                        </div>

                        {/* Success/Error Messages */}
                        {success && (
                            <div className="mb-4 p-4 bg-emerald-950/60 border border-emerald-500/30 rounded-xl text-emerald-300 text-sm flex items-center gap-2">
                                <CheckCircle className="w-4 h-4 shrink-0" /> {success}
                            </div>
                        )}
                        {error && (
                            <div className="mb-4 p-4 bg-rose-950/60 border border-rose-500/30 rounded-xl text-rose-300 text-sm flex items-center gap-2">
                                <AlertTriangle className="w-4 h-4 shrink-0" /> {error}
                            </div>
                        )}

                        {/* Subscribe Form */}
                        {showForm && (
                            <form onSubmit={handleSubscribe} className="editorial-card rounded-3xl p-6 mb-6 border-[#D4AF37]/35">
                                <h4 className="text-lg font-display font-semibold text-[#FBF8F1] mb-4">Subscribe to Flight Alert</h4>
                                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-5">
                                    <div>
                                        <label className="block text-[#C7D6CF] text-xs font-semibold mb-1.5">Flight Number *</label>
                                        <input
                                            type="text"
                                            value={flightNumber}
                                            onChange={e => setFlightNumber(e.target.value.toUpperCase())}
                                            placeholder="SV113"
                                            required
                                            className="w-full bg-[#021A14] border border-[#D4AF37]/25 rounded-xl px-4 py-3 text-[#FBF8F1] placeholder-[#C7D6CF]/40 focus:outline-none focus:border-[#D4AF37] transition-all uppercase font-semibold"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-[#C7D6CF] text-xs font-semibold mb-1.5">Departure Date *</label>
                                        <CustomDatePicker
                                            value={departureDate}
                                            onChange={setDepartureDate}
                                            placeholder="Select Date"
                                            customClasses="w-full bg-[#021A14] border border-[#D4AF37]/25 rounded-xl px-4 py-3 text-[#FBF8F1] focus:outline-none focus:border-[#D4AF37] transition-all flex items-center min-h-[48px]"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-[#C7D6CF] text-xs font-semibold mb-1.5">Passenger Name</label>
                                        <input
                                            type="text"
                                            value={passengerName}
                                            onChange={e => setPassengerName(e.target.value)}
                                            placeholder="Tariq Al-Mansour"
                                            className="w-full bg-[#021A14] border border-[#D4AF37]/25 rounded-xl px-4 py-3 text-[#FBF8F1] placeholder-[#C7D6CF]/40 focus:outline-none focus:border-[#D4AF37] transition-all"
                                        />
                                    </div>
                                </div>
                                <div className="flex gap-3">
                                    <button
                                        type="submit"
                                        disabled={subscribing}
                                        className="px-6 py-2.5 bg-[#D4AF37] text-[#021A14] font-extrabold rounded-xl hover:bg-[#F3E5AB] transition-all disabled:opacity-50 shadow-lg shadow-[#D4AF37]/20"
                                    >
                                        {subscribing ? 'Subscribing...' : 'Subscribe'}
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setShowForm(false)}
                                        className="px-6 py-2.5 bg-[#021A14] border border-[#D4AF37]/20 text-[#C7D6CF] font-medium rounded-xl hover:text-[#FBF8F1] transition-all"
                                    >
                                        Cancel
                                    </button>
                                </div>
                            </form>
                        )}

                        {/* Subscriptions */}
                        {loading ? (
                            <div className="text-center py-12">
                                <div className="w-8 h-8 border-2 border-[#064E3B] border-t-[#D4AF37] rounded-full animate-spin mx-auto mb-3" />
                                <p className="text-[#C7D6CF]/80 text-sm">Loading subscriptions...</p>
                            </div>
                        ) : subscriptions.length === 0 ? (
                            <div className="editorial-card rounded-3xl p-12 text-center">
                                <Bell className="w-12 h-12 text-[#D4AF37]/40 mx-auto mb-3" />
                                <p className="text-[#FBF8F1] font-semibold">No active alert subscriptions</p>
                                <p className="text-[#C7D6CF]/70 text-sm mt-1">Click &ldquo;Add Alert&rdquo; to get notified about flight delays and changes</p>
                            </div>
                        ) : (
                            <div className="space-y-3">
                                {subscriptions.map(sub => {
                                    const st = statusChecks[sub.x_flight_number];
                                    const cfg = st ? (STATUS_CONFIG[st.status] || STATUS_CONFIG.unknown) : null;
                                    const Icon = cfg?.icon || Plane;

                                    return (
                                        <div
                                            key={sub.id}
                                            className="editorial-card rounded-2xl p-5 hover:border-[#D4AF37]/45 transition-all group"
                                        >
                                            <div className="flex items-center justify-between gap-4">
                                                <div className="flex items-center gap-4">
                                                    <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${cfg?.bg || 'bg-[#021A14] border border-[#D4AF37]/20'}`}>
                                                        <Icon className={`w-6 h-6 ${cfg?.color || 'text-[#D4AF37]'}`} />
                                                    </div>
                                                    <div>
                                                        <div className="flex items-center gap-2">
                                                            <span className="text-[#FBF8F1] font-bold text-lg">{sub.x_flight_number}</span>
                                                            {cfg && (
                                                                <span className={`text-xs font-bold px-2.5 py-0.5 rounded-full ${cfg.bg} ${cfg.color}`}>
                                                                    {cfg.label}
                                                                </span>
                                                            )}
                                                        </div>
                                                        <p className="text-[#C7D6CF]/80 text-sm mt-0.5">
                                                            {new Date(sub.x_departure_date).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })}
                                                            {sub.x_passenger_name && ` • ${sub.x_passenger_name}`}
                                                        </p>
                                                        {st?.delayMinutes && st.delayMinutes > 0 && (
                                                            <p className="text-[#F3E5AB] text-xs mt-1">
                                                                ⚠️ Delayed by {st.delayMinutes} minutes — {st.details}
                                                            </p>
                                                        )}
                                                    </div>
                                                </div>

                                                <div className="flex items-center gap-2 opacity-80 group-hover:opacity-100 transition-opacity">
                                                    <button
                                                        onClick={() => checkFlightStatus(sub.x_flight_number)}
                                                        className="p-2 text-[#C7D6CF] hover:text-[#D4AF37] bg-[#021A14] border border-[#D4AF37]/20 rounded-xl transition-colors"
                                                        title="Refresh status"
                                                    >
                                                        <Clock className="w-4 h-4" />
                                                    </button>
                                                    <button
                                                        onClick={() => handleUnsubscribe(sub.x_flight_number)}
                                                        className="p-2 text-[#C7D6CF] hover:text-rose-400 bg-[#021A14] border border-[#D4AF37]/20 rounded-xl transition-colors"
                                                        title="Unsubscribe"
                                                    >
                                                        <Trash2 className="w-4 h-4" />
                                                    </button>
                                                </div>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        )}
                    </>
                )}

                {/* Info Banner */}
                <div className="mt-8 editorial-card rounded-3xl p-6 sm:p-8 border-[#D4AF37]/30">
                    <h3 className="text-xl font-display font-semibold text-[#FBF8F1] mb-4">How Flight Alerts Work</h3>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 text-sm">
                        <div className="flex items-start gap-3">
                            <div className="w-8 h-8 rounded-lg bg-[#D4AF37]/15 border border-[#D4AF37]/30 flex items-center justify-center flex-shrink-0">
                                <span className="text-[#D4AF37] font-bold text-xs">1</span>
                            </div>
                            <div>
                                <p className="text-[#FBF8F1] font-semibold">Subscribe</p>
                                <p className="text-[#C7D6CF]/75 text-xs mt-0.5">Add your flight number and departure date</p>
                            </div>
                        </div>
                        <div className="flex items-start gap-3">
                            <div className="w-8 h-8 rounded-lg bg-[#D4AF37]/15 border border-[#D4AF37]/30 flex items-center justify-center flex-shrink-0">
                                <span className="text-[#D4AF37] font-bold text-xs">2</span>
                            </div>
                            <div>
                                <p className="text-[#FBF8F1] font-semibold">We Monitor</p>
                                <p className="text-[#C7D6CF]/75 text-xs mt-0.5">We continuously check your flight status</p>
                            </div>
                        </div>
                        <div className="flex items-start gap-3">
                            <div className="w-8 h-8 rounded-lg bg-[#D4AF37]/15 border border-[#D4AF37]/30 flex items-center justify-center flex-shrink-0">
                                <span className="text-[#D4AF37] font-bold text-xs">3</span>
                            </div>
                            <div>
                                <p className="text-[#FBF8F1] font-semibold">Get Notified</p>
                                <p className="text-[#C7D6CF]/75 text-xs mt-0.5">Receive email alerts for delays, cancellations, and gate changes</p>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
