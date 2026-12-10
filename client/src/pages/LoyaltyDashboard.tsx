import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { getLoyaltyBalance, getLoyaltyHistory, getLoyaltyTiers } from '../services/api';
import Navbar from '../components/Navbar';
import { useAppSettings } from '../context/AppSettings';

interface LoyaltyTier {
    name: string;
    minPoints: number;
    maxPoints: number | null;
    multiplier: number;
    perks: string[];
    color: string;
    icon: string;
}

interface PointsBalance {
    totalPoints: number;
    currentTier: LoyaltyTier;
    nextTier: LoyaltyTier | null;
    pointsToNextTier: number;
    lifetimeEarned: number;
    lifetimeRedeemed: number;
}

interface PointsTransaction {
    id: number;
    date: string;
    type: 'earn' | 'redeem' | 'bonus' | 'adjustment';
    points: number;
    description: string;
    flightNumber?: string;
    bookingReference?: string;
}

const FALLBACK_TIERS: LoyaltyTier[] = [
    { name: 'Bronze', minPoints: 0, maxPoints: 999, multiplier: 1.0, perks: ['Base earning rate', 'Flight status alerts', 'Member-only deals'], color: '#78350f', icon: '🥉' },
    { name: 'Silver', minPoints: 1000, maxPoints: 4999, multiplier: 1.25, perks: ['1.25x point multiplier', 'Priority customer support', 'Seat selection discount'], color: '#94a3b8', icon: '🥈' },
    { name: 'Gold', minPoints: 5000, maxPoints: 14999, multiplier: 1.5, perks: ['1.5x point multiplier', 'Priority flight alerts', 'Free seat selection', 'Lounge access discount'], color: '#D4AF37', icon: '🥇' },
    { name: 'Platinum', minPoints: 15000, maxPoints: null, multiplier: 2.0, perks: ['2x point multiplier', 'Free lounge access', 'Priority boarding', 'Complimentary upgrades', 'Dedicated support line'], color: '#064E3B', icon: '💎' },
];

export default function LoyaltyDashboard() {
    const { language } = useAppSettings();
    const [balance, setBalance] = useState<PointsBalance | null>(null);
    const [history, setHistory] = useState<PointsTransaction[]>([]);
    const [tiers, setTiers] = useState<LoyaltyTier[]>(FALLBACK_TIERS);
    const [email, setEmail] = useState('');
    const [lookupEmail, setLookupEmail] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [activeTab, setActiveTab] = useState<'overview' | 'history' | 'tiers'>('overview');
    const { user, isAuthenticated } = useAuth();

    useEffect(() => {
        const init = async () => {
            try {
                const data = await getLoyaltyTiers();
                if (data.tiers) setTiers(data.tiers);
            } catch (err) {
                console.error('Failed to load tiers', err);
            }

            if (isAuthenticated && user?.identifier) {
                setEmail(user.identifier);
                handleLookup(user.identifier);
            }
        };
        init();
    }, [isAuthenticated, user?.identifier]);

    async function handleLookup(overrideEmail?: string) {
        const targetEmail = overrideEmail || email.trim();
        if (!targetEmail) return;
        setLoading(true);
        setError('');
        setLookupEmail(targetEmail);

        try {
            const [balData, histData] = await Promise.all([
                getLoyaltyBalance(targetEmail),
                getLoyaltyHistory(targetEmail),
            ]);

            setBalance(balData);
            setHistory(histData.transactions || []);
        } catch (err: any) {
            console.error('Loyalty Lookup Error:', err);
            setError('Account not found or service unavailable');
            setBalance(null);
            setHistory([]);
        } finally {
            setLoading(false);
        }
    }

    const progressPercent = balance && balance.nextTier
        ? Math.min(100, ((balance.totalPoints - balance.currentTier.minPoints) / (balance.nextTier.minPoints - balance.currentTier.minPoints)) * 100)
        : 100;

    return (
        <div className={`min-h-screen bg-[#FAF7F0] font-sans text-[#0F241D] relative overflow-x-hidden ${language === 'ar' ? 'dir-rtl' : ''} pb-28`}>
            <div className="relative z-50">
                <Navbar />
            </div>

            <div className="relative z-10 pt-12 max-w-[1440px] mx-auto px-6 lg:px-12">
                {/* Header */}
                <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10 border-b border-[#E6DEC8] pb-8">
                    <div>
                        <span className="text-[11px] font-extrabold uppercase tracking-[0.2em] text-[#9C721B] block mb-2">Rewards Club</span>
                        <h1 className="font-display text-4xl md:text-5xl font-bold text-[#0F241D] tracking-tight leading-none mb-3">
                            {isAuthenticated ? 'My' : 'Arabia Beyond'} <span className="text-[#0B4232] italic">Rewards</span>
                        </h1>
                        <p className="text-sm text-[#4F635B] max-w-md leading-relaxed">
                            Earn points on every flight and hotel booking and unlock airport lounge access and cabin upgrades.
                        </p>
                    </div>

                    {balance && (
                        <div className="flex items-center gap-6 bg-white border border-[#E6DEC8] shadow-sm rounded-3xl px-8 py-5">
                            <div>
                                <p className="text-[10px] font-extrabold text-[#9C721B] uppercase tracking-[0.18em] mb-1">Available Points</p>
                                <div className="font-display text-4xl font-bold text-[#0B4232] tabular-nums leading-none">
                                    {balance.totalPoints.toLocaleString()}
                                </div>
                            </div>
                            <div className="w-px h-12 bg-[#E6DEC8]" />
                            <div className="flex flex-col items-end">
                                <p className="text-[10px] font-bold text-[#5B6E66] uppercase tracking-wider mb-1">Status Tier</p>
                                <div className="flex items-center gap-2 px-3 py-1 bg-[#FAF2DE] rounded-full border border-[#E6D19C]">
                                    <span className="text-sm">{balance.currentTier.icon}</span>
                                    <span className="text-[10px] font-extrabold text-[#8F6514] uppercase tracking-wider">{balance.currentTier.name}</span>
                                </div>
                            </div>
                        </div>
                    )}
                </div>

                {/* Email Lookup */}
                {!balance && (
                    <div className="max-w-xl mx-auto mt-12">
                        <div className="bg-white border border-[#E6DEC8] shadow-lg rounded-3xl p-10 text-center relative overflow-hidden">
                            <div className="absolute top-0 left-0 w-full h-1.5 bg-gradient-to-r from-[#0B4232] via-[#C4942E] to-[#0B4232]" />

                            <div className="w-20 h-20 bg-[#FAF7F0] rounded-full flex items-center justify-center mx-auto mb-6 border border-[#E6DEC8]">
                                <span className="text-3xl">💎</span>
                            </div>

                            <h2 className="font-display text-3xl font-bold text-[#0F241D] mb-2">Check Your Points Balance</h2>
                            <p className="text-sm text-[#4F635B] mb-8">Enter your email address to view your points balance and membership tier benefits.</p>

                            <div className="space-y-4">
                                <input
                                    type="email"
                                    value={email}
                                    onChange={e => setEmail(e.target.value)}
                                    onKeyDown={e => e.key === 'Enter' && handleLookup()}
                                    placeholder="member@arabiabeyond.com"
                                    className="w-full h-14 bg-[#FAF7F0] border border-[#E6DEC8] rounded-2xl px-6 text-sm text-[#0F241D] placeholder:text-[#8E9B95] focus:outline-none focus:border-[#0B4232] transition-all"
                                />
                                <button
                                    onClick={() => handleLookup()}
                                    disabled={loading}
                                    className="w-full h-14 bg-[#0B4232] text-white font-bold rounded-2xl hover:bg-[#083326] transition-all shadow-md disabled:opacity-50 text-xs uppercase tracking-wider"
                                >
                                    {loading ? 'Checking...' : 'View Points Balance'}
                                </button>
                            </div>

                            {error && (
                                <div className="mt-6 p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold">
                                    {error}
                                </div>
                            )}
                        </div>
                    </div>
                )}

                {/* Logged in UI */}
                {balance && (
                    <div className="flex flex-col lg:flex-row gap-8">
                        <div className="lg:w-[380px] shrink-0 flex flex-col gap-6">
                            <div className="bg-[#0B4232] text-white rounded-3xl p-8 shadow-xl relative overflow-hidden">
                                <div className="relative z-10 flex flex-col gap-8">
                                    <div className="flex items-start justify-between">
                                        <div>
                                            <p className="text-[10px] font-bold text-[#E8C56E] uppercase tracking-wider mb-1.5">Member Email</p>
                                            <h2 className="text-sm font-bold text-white truncate max-w-[220px]">{lookupEmail}</h2>
                                        </div>
                                        <div className="w-12 h-12 rounded-2xl bg-white/10 border border-white/20 flex items-center justify-center text-2xl">
                                            {balance.currentTier.icon}
                                        </div>
                                    </div>

                                    <div>
                                        <div className="flex items-baseline gap-2 mb-6">
                                            <span className="font-display text-6xl font-bold text-[#E8C56E] tracking-tight">
                                                {balance.totalPoints.toLocaleString()}
                                            </span>
                                            <span className="text-white/80 text-xs font-bold uppercase tracking-wider">pts</span>
                                        </div>

                                        <div className="bg-[#083326] border border-white/15 rounded-2xl p-5">
                                            <div className="flex items-center justify-between mb-3">
                                                <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#E8C56E]">
                                                    {balance.currentTier.name}
                                                </span>
                                                {balance.nextTier && (
                                                    <span className="text-[10px] font-bold uppercase tracking-wider text-[#D2E2DC]">
                                                        {balance.pointsToNextTier.toLocaleString()} to {balance.nextTier.name}
                                                    </span>
                                                )}
                                            </div>
                                            <div className="h-1.5 bg-white/15 rounded-full overflow-hidden">
                                                <div
                                                    className="h-full bg-[#E8C56E] rounded-full transition-all duration-1000 ease-out"
                                                    style={{ width: `${progressPercent}%` }}
                                                />
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <div className="bg-white border border-[#E6DEC8] shadow-sm rounded-3xl p-6 text-center">
                                    <p className="text-[10px] font-bold text-[#0B4232] uppercase tracking-wider mb-2">Lifetime Earned</p>
                                    <p className="font-display text-2xl font-bold text-[#0F241D] tabular-nums">{balance.lifetimeEarned.toLocaleString()}</p>
                                </div>
                                <div className="bg-white border border-[#E6DEC8] shadow-sm rounded-3xl p-6 text-center">
                                    <p className="text-[10px] font-bold text-[#9C721B] uppercase tracking-wider mb-2">Redeemed</p>
                                    <p className="font-display text-2xl font-bold text-[#0F241D] tabular-nums">{balance.lifetimeRedeemed.toLocaleString()}</p>
                                </div>
                            </div>
                        </div>

                        <div className="flex-1 bg-white border border-[#E6DEC8] shadow-sm rounded-3xl overflow-hidden flex flex-col">
                            <div className="flex items-center px-8 border-b border-[#EFE9DB] pt-7 gap-8">
                                {[
                                    { id: 'overview', label: 'Overview' },
                                    { id: 'history', label: 'Points History' },
                                    { id: 'tiers', label: 'Membership Tiers' }
                                ].map(tab => (
                                    <button
                                        key={tab.id}
                                        onClick={() => setActiveTab(tab.id as any)}
                                        className={`pb-4 text-xs font-bold uppercase tracking-wider transition-all relative ${
                                            activeTab === tab.id ? 'text-[#0B4232]' : 'text-[#6E7F78] hover:text-[#0F241D]'
                                        }`}
                                    >
                                        {tab.label}
                                        {activeTab === tab.id && (
                                            <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#0B4232] rounded-t-full" />
                                        )}
                                    </button>
                                ))}
                            </div>

                            <div className="p-8 flex-1 overflow-y-auto">
                                {activeTab === 'overview' && (
                                    <div className="space-y-8 animate-in fade-in duration-500">
                                        <div className="bg-[#FAF7F0] border border-[#E6DEC8] rounded-3xl p-8">
                                            <h3 className="text-xs font-extrabold text-[#0B4232] uppercase tracking-wider mb-6">Your Current Benefits</h3>
                                            <ul className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                                {balance.currentTier.perks.map((perk, i) => (
                                                    <li key={i} className="flex items-center gap-3">
                                                        <div className="w-6 h-6 rounded-full bg-[#EDF5F2] text-[#0B4232] border border-[#C6DED5] flex items-center justify-center shrink-0">
                                                            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                                                            </svg>
                                                        </div>
                                                        <span className="text-xs font-bold text-[#0F241D]">{perk}</span>
                                                    </li>
                                                ))}
                                            </ul>
                                        </div>

                                        {balance.nextTier && (
                                            <div>
                                                <h3 className="text-xs font-extrabold text-[#5B6E66] uppercase tracking-wider mb-5">Unlock at {balance.nextTier.name}</h3>
                                                <ul className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                                    {balance.nextTier.perks.map((perk, i) => (
                                                        <li key={i} className="flex items-center gap-3 opacity-75">
                                                            <div className="w-6 h-6 rounded-full bg-[#FAF7F0] border border-[#E6DEC8] text-[#9C721B] flex items-center justify-center shrink-0">
                                                                <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                                                                </svg>
                                                            </div>
                                                            <span className="text-xs font-semibold text-[#4F635B]">{perk}</span>
                                                        </li>
                                                    ))}
                                                </ul>
                                            </div>
                                        )}
                                    </div>
                                )}

                                {activeTab === 'history' && (
                                    <div className="animate-in fade-in duration-500">
                                        {history.length > 0 ? (
                                            <div className="border border-[#E6DEC8] rounded-2xl overflow-hidden">
                                                <table className="w-full text-left">
                                                    <thead className="bg-[#FAF7F0] border-b border-[#E6DEC8]">
                                                        <tr>
                                                            <th className="px-6 py-4 text-[10px] font-extrabold text-[#0B4232] uppercase tracking-wider">Date</th>
                                                            <th className="px-6 py-4 text-[10px] font-extrabold text-[#0B4232] uppercase tracking-wider">Activity</th>
                                                            <th className="px-6 py-4 text-[10px] font-extrabold text-[#0B4232] uppercase tracking-wider">Points</th>
                                                        </tr>
                                                    </thead>
                                                    <tbody className="divide-y divide-[#EFE9DB]">
                                                        {history.map(tx => (
                                                            <tr key={tx.id} className="hover:bg-[#FAF7F0]/70 transition-colors">
                                                                <td className="px-6 py-4 text-xs font-bold text-[#4F635B] whitespace-nowrap">
                                                                    {new Date(tx.date).toLocaleDateString()}
                                                                </td>
                                                                <td className="px-6 py-4">
                                                                    <p className="text-xs font-bold text-[#0F241D]">{tx.description}</p>
                                                                    {(tx.flightNumber || tx.bookingReference) && (
                                                                        <div className="flex items-center gap-2 mt-1">
                                                                            {tx.flightNumber && <span className="text-[10px] font-bold text-[#0B4232] uppercase tracking-wider bg-[#FAF7F0] border border-[#E6DEC8] px-2 rounded">{tx.flightNumber}</span>}
                                                                            {tx.bookingReference && <span className="text-[10px] font-bold text-[#5B6E66] uppercase tracking-wider">Ref: {tx.bookingReference}</span>}
                                                                        </div>
                                                                    )}
                                                                </td>
                                                                <td className="px-6 py-4">
                                                                    <span className={`text-xs font-black uppercase tracking-wider ${
                                                                        tx.type === 'earn' || tx.type === 'bonus' ? 'text-emerald-700' : 'text-rose-600'
                                                                    }`}>
                                                                        {tx.type === 'earn' || tx.type === 'bonus' ? '+' : '-'}{Math.abs(tx.points).toLocaleString()}
                                                                    </span>
                                                                </td>
                                                            </tr>
                                                        ))}
                                                    </tbody>
                                                </table>
                                            </div>
                                        ) : (
                                            <div className="text-center py-12">
                                                <div className="w-16 h-16 bg-[#FAF7F0] border border-[#E6DEC8] rounded-full flex items-center justify-center mx-auto mb-4 text-2xl">📋</div>
                                                <p className="font-display text-lg font-bold text-[#0F241D]">No activity recorded yet</p>
                                                <p className="text-xs text-[#5B6E66] mt-1">Points earned on completed trips appear here automatically.</p>
                                            </div>
                                        )}
                                    </div>
                                )}

                                {activeTab === 'tiers' && (
                                    <div className="animate-in fade-in duration-500 space-y-4">
                                        {tiers.map((tier) => {
                                            const isCurrent = balance.currentTier.name === tier.name;
                                            return (
                                                <div key={tier.name} className={`border rounded-3xl p-6 transition-all ${
                                                    isCurrent ? 'bg-[#FAF7F0] border-[#0B4232] shadow-md' : 'bg-white border-[#E6DEC8] hover:border-[#C4942E]'
                                                }`}>
                                                    <div className="flex items-start justify-between mb-4">
                                                        <div className="flex items-center gap-3">
                                                            <div className="w-12 h-12 rounded-2xl bg-white border border-[#E6DEC8] flex items-center justify-center text-2xl shadow-sm">
                                                                {tier.icon}
                                                            </div>
                                                            <div>
                                                                <h4 className="font-display text-xl font-bold text-[#0F241D]">{tier.name}</h4>
                                                                <p className="text-[10px] font-bold uppercase tracking-wider text-[#5B6E66]">
                                                                    {tier.minPoints.toLocaleString()} {tier.maxPoints ? `- ${tier.maxPoints.toLocaleString()} pts` : '+ pts'}
                                                                </p>
                                                            </div>
                                                        </div>
                                                        {isCurrent && (
                                                            <span className="text-[10px] font-bold bg-[#0B4232] text-white px-3 py-1 rounded-full uppercase tracking-wider">
                                                                Current Tier
                                                            </span>
                                                        )}
                                                    </div>

                                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-4">
                                                        <div className="flex items-center gap-2">
                                                            <div className="w-4 h-4 rounded-full bg-[#FAF2DE] text-[#9C721B] flex items-center justify-center">
                                                                <svg className="w-2.5 h-2.5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" /></svg>
                                                            </div>
                                                            <span className="text-xs font-bold text-[#9C721B]">
                                                                {tier.multiplier}x Points Multiplier
                                                            </span>
                                                        </div>
                                                        {tier.perks.slice(0, 3).map((perk, i) => (
                                                            <div key={i} className="flex items-center gap-2">
                                                                <div className="w-4 h-4 rounded-full bg-[#EDF5F2] text-[#0B4232] flex items-center justify-center">
                                                                    <svg className="w-2.5 h-2.5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" /></svg>
                                                                </div>
                                                                <span className="text-xs font-medium text-[#4F635B] truncate">
                                                                    {perk}
                                                                </span>
                                                            </div>
                                                        ))}
                                                    </div>
                                                </div>
                                            );
                                        })}
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}
