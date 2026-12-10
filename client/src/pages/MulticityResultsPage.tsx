import React, { useState, useEffect, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { searchFlights } from '../services/api';
import { useAppSettings, CURRENCIES, LANGUAGES } from '../context/AppSettings';

/* ─── Types ─── */
interface FlightResult {
    origin: string;
    destination: string;
    airline: string;
    airlineCode: string;
    price: string;
    currency: string;
    departureTime: string;
    arrivalTime: string;
    departureDate: string;
    arrivalDate: string;
    duration: string;
    durationMinutes: number;
    stops: number;
    stopCities: string[];
    flightNumbers: string;
    segments: any[];
}

interface LegData {
    id: number;
    origin: string;
    destination: string;
    date: string;
}

type SortMode = 'price' | 'fastest' | 'smart';

/* ─── Common Airlines ─── */
const COMMON_AIRLINES: Record<string, string> = {
    '6E': 'IndiGo', 'AI': 'Air India', 'UK': 'Vistara', 'SG': 'SpiceJet',
    'I5': 'AirAsia India', 'G8': 'Go First', 'QP': 'Akasa Air', 'IX': 'Air India Express',
    'AA': 'American Airlines', 'DL': 'Delta Air Lines', 'UA': 'United Airlines',
    'BA': 'British Airways', 'LH': 'Lufthansa', 'AF': 'Air France', 'EK': 'Emirates',
    'QR': 'Qatar Airways', 'EY': 'Etihad Airways', 'SQ': 'Singapore Airlines',
    'CX': 'Cathay Pacific', 'AC': 'Air Canada', 'QF': 'Qantas', 'VS': 'Virgin Atlantic',
    'TK': 'Turkish Airlines', 'JL': 'Japan Airlines', 'NH': 'ANA', 'NZ': 'Air New Zealand',
    'KL': 'KLM', 'SU': 'Aeroflot', 'IB': 'Iberia', 'AZ': 'Alitalia', 'SV': 'Saudia',
    'FR': 'Ryanair', 'U2': 'easyJet', 'W6': 'Wizz Air', 'VY': 'Vueling', 'DY': 'Norwegian',
    'TP': 'TAP Air Portugal', 'AY': 'Finnair', 'LX': 'Swiss', 'OS': 'Austrian Airlines',
};

function airlineColor(code: string): string {
    const colors: Record<string, string> = {
        'TP': '#00563F', 'B6': '#003876', 'AA': '#C8102E', 'BA': '#2E5090',
        'DL': '#C01933', 'UA': '#0032A5', 'AF': '#002157', 'LH': '#05164D',
        'EI': '#006850', 'IB': '#D52B2B', 'VS': '#E41C23', 'EK': '#C8102E',
        'QR': '#5C0632', 'TK': '#CE1126', 'AC': '#F01428', 'AZ': '#0B522B',
        '6E': '#001B94', 'AI': '#E31837', 'UK': '#5A2E8A', 'SG': '#EB1B23',
    };
    return colors[code] || '#4F46E5';
}

/* ─── Sort helper ─── */
function sortFlights(results: FlightResult[], mode: SortMode): FlightResult[] {
    const s = [...results];
    switch (mode) {
        case 'price': return s.sort((a, b) => parseFloat(a.price) - parseFloat(b.price));
        case 'fastest': return s.sort((a, b) => (a.durationMinutes || 0) - (b.durationMinutes || 0));
        case 'smart':
        default:
            return s.sort((a, b) => {
                const sa = parseFloat(a.price) * 0.6 + (a.durationMinutes || 0) * 0.4;
                const sb = parseFloat(b.price) * 0.6 + (b.durationMinutes || 0) * 0.4;
                return sa - sb;
            });
    }
}

/* ═══════════════════════════════════════════════════════════════
   MulticityResultsPage
   ═══════════════════════════════════════════════════════════════ */
export default function MulticityResultsPage() {
    const location = useLocation();
    const navigate = useNavigate();
    const { t, convertPrice, language, currency, setCurrency, setLanguage } = useAppSettings();

    // Receive data from MulticityPage
    const state = location.state as {
        legs: LegData[];
        adults: number;
        cabin: string;
    } | null;

    const legs = state?.legs || [];
    const adults = state?.adults || 1;
    const cabin = state?.cabin || 'ECONOMY';

    // Results per leg
    const [legResults, setLegResults] = useState<FlightResult[][]>([]);
    const [legFiltered, setLegFiltered] = useState<FlightResult[][]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [sortMode, setSortMode] = useState<SortMode>('smart');
    const [totalResults, setTotalResults] = useState(0);

    // Filter state
    const [filterStops, setFilterStops] = useState<Record<number, number[]>>({}); // legIndex -> allowed stops
    const [filterAirlines, setFilterAirlines] = useState<string[]>([]);
    const [activeLegFilter, setActiveLegFilter] = useState(0);
    const [showDetails, setShowDetails] = useState<Record<string, boolean>>({});

    // Segment Selection State
    const [activeTab, setActiveTab] = useState(0);
    const [selectedFlights, setSelectedFlights] = useState<(FlightResult | null)[]>(new Array(legs.length).fill(null));

    // Navbar dropdowns
    const [showCurrencyMenu, setShowCurrencyMenu] = useState(false);
    const [showLangMenu, setShowLangMenu] = useState(false);
    const currRef = useRef<HTMLDivElement>(null);
    const langRef = useRef<HTMLDivElement>(null);

    const currentCurr = CURRENCIES.find(c => c.code === currency) || CURRENCIES[0];
    const currentLang = LANGUAGES.find(l => l.code === language) || LANGUAGES[0];

    useEffect(() => {
        const handler = (e: MouseEvent) => {
            if (currRef.current && !currRef.current.contains(e.target as Node)) setShowCurrencyMenu(false);
            if (langRef.current && !langRef.current.contains(e.target as Node)) setShowLangMenu(false);
        };
        document.addEventListener('mousedown', handler);
        return () => document.removeEventListener('mousedown', handler);
    }, []);

    // ── Fetch all legs in parallel ──
    useEffect(() => {
        if (!legs.length) { setLoading(false); return; }

        async function fetchAllLegs() {
            setLoading(true);
            setError(null);
            try {
                const promises = legs.map(leg =>
                    searchFlights({
                        origin: leg.origin,
                        destination: leg.destination,
                        departureDate: leg.date,
                        adults,
                        cabin,
                    }).then(res => {
                        const data = Array.isArray(res) ? res : (res as any).offers || [];
                        return data as FlightResult[];
                    })
                );
                const results = await Promise.all(promises);
                setLegResults(results);
                setLegFiltered(results);
                setTotalResults(results.reduce((t, r) => t + r.length, 0));

                // Pre-select the cheapest flight for each leg if available
                const initialSelections = results.map(legRes =>
                    legRes.length > 0 ? [...legRes].sort((a, b) => parseFloat(a.price) - parseFloat(b.price))[0] : null
                );
                setSelectedFlights(initialSelections);
            } catch (err: any) {
                setError(err?.message || 'Search failed');
            } finally {
                setLoading(false);
            }
        }
        fetchAllLegs();
    }, []);

    // ── Apply filters ──
    useEffect(() => {
        const filtered = legResults.map((results, legIdx) => {
            let out = [...results];
            // Filter stops for this leg
            const allowedStops = filterStops[legIdx];
            if (allowedStops && allowedStops.length > 0) {
                out = out.filter(f => {
                    const stopsCount = Number(f.stops);
                    if (allowedStops.includes(0) && stopsCount === 0) return true;
                    if (allowedStops.includes(1) && stopsCount === 1) return true;
                    if (allowedStops.includes(2) && stopsCount >= 2) return true;
                    return false;
                });
            }
            // Filter airlines (global)
            if (filterAirlines.length > 0) {
                out = out.filter(f => filterAirlines.includes(f.airlineCode));
            }
            return out;
        });
        setLegFiltered(filtered);
    }, [filterStops, filterAirlines, legResults]);

    // ── Sorted results per leg ──
    const sortedPerLeg = legFiltered.map(results => sortFlights(results, sortMode));

    // ── All airlines across all legs for filter ──
    const allAirlines = Array.from(
        new Set(legResults.flatMap(results => results.map(f => f.airlineCode)))
    ).filter(Boolean);

    // ── Cheapest/fastest per leg for badges ──
    const cheapestPerLeg = sortedPerLeg.map(results =>
        results.length ? [...results].sort((a, b) => parseFloat(a.price) - parseFloat(b.price))[0] : null
    );

    // ── Stats for sort tabs ──

    const fastestPerLeg = sortedPerLeg.map(results =>
        results.length ? [...results].sort((a, b) => (a.durationMinutes || 0) - (b.durationMinutes || 0))[0] : null
    );

    // ── Toggle stops filter ──
    const toggleStopFilter = (legIdx: number, stops: number) => {
        setFilterStops(prev => {
            const current = prev[legIdx] || [];
            const updated = current.includes(stops)
                ? current.filter(s => s !== stops)
                : [...current, stops];
            return { ...prev, [legIdx]: updated };
        });
    };

    // ── Toggle airline filter ──
    const toggleAirlineFilter = (code: string) => {
        setFilterAirlines(prev =>
            prev.includes(code) ? prev.filter(c => c !== code) : [...prev, code]
        );
    };

    // ── Format duration from minutes ──
    const formatDuration = (mins: number) => {
        const h = Math.floor(mins / 60);
        const m = mins % 60;
        return `${h}h ${m.toString().padStart(2, '0')}m`;
    };

    // ── No state passed ──
    if (!state || !legs.length) {
        return (
            <div className="min-h-screen bg-[#021A14] arabian-lattice text-[#FBF8F1] flex items-center justify-center p-6">
                <div className="text-center editorial-card rounded-3xl p-12 border border-[#D4AF37]/30 max-w-md w-full">
                    <span className="text-5xl mb-4 block">✈️</span>
                    <h2 className="font-serif text-3xl font-bold text-[#FBF8F1] mb-2">No Journey Data</h2>
                    <p className="text-sm text-[#C7D6CF] mb-8">Start by composing your multi-destination itinerary.</p>
                    <button onClick={() => navigate('/multicity')} className="px-7 py-3 bg-[#D4AF37] text-[#021A14] rounded-xl font-black text-xs uppercase tracking-widest hover:bg-[#c49b2a] transition">
                        Compose Multi-City Trip
                    </button>
                </div>
            </div>
        );
    }

    return (
        <div className={`min-h-screen bg-[#021A14] arabian-lattice text-[#FBF8F1] font-sans ${language === 'ar' ? 'dir-rtl' : ''}`}>
            <div className="fixed inset-0 z-0 pointer-events-none">
                <div className="absolute -top-32 right-0 w-[560px] h-[560px] bg-[#064E3B]/35 rounded-full blur-[160px]" />
                <div className="absolute bottom-0 left-0 w-[480px] h-[480px] bg-[#D4AF37]/10 rounded-full blur-[150px]" />
            </div>

            {/* ═══ HEADER ═══ */}
            <header className="bg-[#021A14]/95 backdrop-blur-2xl text-[#FBF8F1] sticky top-0 z-40 border-b border-[#D4AF37]/20 shadow-2xl">
                <div className="max-w-7xl mx-auto px-4 md:px-6 py-4 flex flex-wrap items-center justify-between gap-4">
                    <div className="flex items-center gap-4 flex-1 min-w-0">
                        <button onClick={() => navigate('/multicity')} className="text-[#F3E5AB] hover:text-[#D4AF37] transition-colors flex items-center gap-1.5 shrink-0 text-sm font-bold">
                            <span>←</span>
                            <span>{t('home')}</span>
                        </button>
                        <div className="h-6 w-px bg-[#D4AF37]/20 hidden md:block shrink-0" />

                        <div className="flex items-center gap-3 overflow-x-auto min-w-0">
                            {legs.map((leg, idx) => (
                                <div key={idx} className={`flex items-center gap-2 shrink-0 ${activeTab === idx ? 'opacity-100' : 'opacity-50'}`}>
                                    {idx > 0 && <div className="w-px h-5 bg-[#D4AF37]/25" />}
                                    <div className="flex items-center gap-1.5">
                                        <span className="font-bold text-sm md:text-base text-[#FBF8F1]">{leg.origin}</span>
                                        <span className="text-[#D4AF37]">→</span>
                                        <span className="font-bold text-sm md:text-base text-[#FBF8F1]">{leg.destination}</span>
                                    </div>
                                    <span className="text-xs text-[#C7D6CF]">{leg.date}</span>
                                </div>
                            ))}
                        </div>
                    </div>

                    <div className="flex items-center gap-3 shrink-0">
                        <div className="text-xs font-bold text-[#F3E5AB] hidden md:block">
                            👤 {adults} {adults > 1 ? 'Travellers' : 'Traveller'}
                        </div>

                        <div className="relative" ref={langRef}>
                            <button onClick={() => { setShowLangMenu(!showLangMenu); setShowCurrencyMenu(false); }}
                                className="flex items-center gap-1.5 transition-colors px-2.5 py-1.5 rounded-xl bg-[#03281E] border border-[#D4AF37]/25 hover:border-[#D4AF37] text-[#FBF8F1] text-xs font-bold">
                                <span>{currentLang.flag}</span><span>{currentLang.code.toUpperCase()}</span>
                                <svg className={`w-3 h-3 text-[#D4AF37] transition-transform ${showLangMenu ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" /></svg>
                            </button>
                            {showLangMenu && (
                                <div className="absolute right-0 top-full mt-2 bg-[#03281E] backdrop-blur-xl rounded-2xl shadow-2xl border border-[#D4AF37]/35 p-3 w-[360px] md:w-[420px] z-50 text-[#FBF8F1] max-h-[70vh] overflow-y-auto">
                                    <h3 className="text-[10px] font-black text-[#D4AF37] uppercase tracking-widest mb-3 px-2">Select Language</h3>
                                    <div className="grid grid-cols-2 gap-1">
                                        {LANGUAGES.map(lang => (
                                            <button key={lang.code} onClick={() => { setLanguage(lang.code); setShowLangMenu(false); }}
                                                className={`w-full text-left px-3 py-2.5 rounded-xl flex items-center gap-2 text-sm hover:bg-[#064E3B]/70 transition-colors ${language === lang.code ? 'text-[#D4AF37] ring-1 ring-[#D4AF37]/40 bg-[#064E3B]' : 'text-[#C7D6CF]'}`}>
                                                <span className="text-lg leading-none shrink-0">{lang.flag}</span>
                                                <span className="font-medium whitespace-nowrap">{lang.name}</span>
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </div>

                        <div className="relative" ref={currRef}>
                            <button onClick={() => { setShowCurrencyMenu(!showCurrencyMenu); setShowLangMenu(false); }}
                                className="flex items-center gap-1.5 transition-colors px-2.5 py-1.5 rounded-xl bg-[#03281E] border border-[#D4AF37]/25 hover:border-[#D4AF37] text-[#FBF8F1] text-xs font-bold">
                                <span>{currentCurr.flag}</span><span>{currentCurr.code}</span>
                                <svg className={`w-3 h-3 text-[#D4AF37] transition-transform ${showCurrencyMenu ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" /></svg>
                            </button>
                            {showCurrencyMenu && (
                                <div className="absolute right-0 top-full mt-2 bg-[#03281E] backdrop-blur-xl rounded-2xl shadow-2xl border border-[#D4AF37]/35 p-3 w-[380px] md:w-[480px] z-50 text-[#FBF8F1] max-h-[70vh] overflow-y-auto">
                                    <h3 className="text-[10px] font-black text-[#D4AF37] uppercase tracking-widest mb-3 px-2">Select Currency</h3>
                                    <div className="grid grid-cols-3 gap-x-2 gap-y-1">
                                        {CURRENCIES.map(curr => (
                                            <button key={curr.code} onClick={() => { setCurrency(curr.code); setShowCurrencyMenu(false); }}
                                                className={`w-full text-left px-3 py-2.5 rounded-xl flex items-center gap-2 text-sm hover:bg-[#064E3B]/70 transition-colors ${currency === curr.code ? 'text-[#D4AF37] ring-1 ring-[#D4AF37]/40 bg-[#064E3B]' : 'text-[#C7D6CF]'}`}>
                                                <span className="text-lg leading-none shrink-0">{curr.flag}</span>
                                                <div className="flex flex-col min-w-0">
                                                    <div className="flex items-baseline gap-1"><span className="font-bold text-[#FBF8F1] leading-none">{curr.code}</span><span className="text-[10px] text-[#D4AF37] font-medium shrink-0">{curr.symbol}</span></div>
                                                    <span className="text-[10px] text-[#C7D6CF]/70 whitespace-nowrap mt-0.5 truncate">{curr.name}</span>
                                                </div>
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </div>

                        <button onClick={() => navigate('/multicity')}
                            className="text-xs font-black uppercase tracking-wider px-4 py-2 rounded-xl bg-[#D4AF37] text-[#021A14] hover:bg-[#c49b2a] transition-colors hidden md:block">
                            Modify Search
                        </button>
                    </div>
                </div>
            </header>

            {/* ═══ MAIN CONTENT ═══ */}
            <main className="max-w-7xl mx-auto px-4 md:px-6 py-8 relative z-10">
                {loading && (
                    <div className="py-24 flex flex-col items-center justify-center text-[#F3E5AB]">
                        <svg className="animate-spin mb-4 h-10 w-10 text-[#D4AF37]" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                        </svg>
                        <p className="text-xs font-bold uppercase tracking-[0.25em] animate-pulse">Synchronizing {legs.length} Flight Legs...</p>
                    </div>
                )}

                {error && (
                    <div className="text-base text-rose-200 editorial-card border-rose-500/35 rounded-3xl px-6 py-8 text-center max-w-lg mx-auto">
                        <p className="font-serif text-xl font-bold text-[#FBF8F1] mb-2">Search Failed</p>
                        <p className="text-sm text-[#C7D6CF]">{error}</p>
                        <button onClick={() => navigate('/multicity')} className="mt-5 text-xs font-black uppercase tracking-widest px-6 py-3 bg-[#D4AF37] text-[#021A14] rounded-xl hover:bg-[#c49b2a] transition">Go Back</button>
                    </div>
                )}

                {!loading && !error && (
                    <div className="flex gap-6 items-start">
                        {/* ═══ LEFT SIDEBAR ═══ */}
                        <aside className="hidden lg:block w-[270px] shrink-0 space-y-5 sticky top-24">
                            <div className="editorial-card rounded-3xl p-6">
                                <div className="flex items-center justify-between mb-5 pb-3 border-b border-[#D4AF37]/15">
                                    <h3 className="font-serif text-lg font-bold text-[#FBF8F1]">{totalResults} Results</h3>
                                    <button onClick={() => { setFilterStops({}); setFilterAirlines([]); }}
                                        className="text-[10px] text-[#D4AF37] font-black hover:underline uppercase tracking-widest">
                                        Reset All
                                    </button>
                                </div>

                                <div className="mb-6">
                                    <h4 className="text-xs font-black text-[#D4AF37] uppercase tracking-widest mb-3 flex items-center gap-2">
                                        Stops Per Leg
                                    </h4>

                                    <div className="flex flex-wrap gap-1.5 mb-3">
                                        {legs.map((_, idx) => (
                                            <button key={idx}
                                                onClick={() => { setActiveLegFilter(idx); setActiveTab(idx); }}
                                                className={`flex-1 min-w-[60px] text-[10px] font-black uppercase tracking-wider py-2 px-1 rounded-xl transition-all border ${activeLegFilter === idx
                                                    ? 'bg-[#D4AF37] border-[#D4AF37] text-[#021A14]'
                                                    : 'bg-[#021A14] border-[#D4AF37]/20 text-[#C7D6CF] hover:border-[#D4AF37]/50'}`}>
                                                LEG {idx + 1}
                                            </button>
                                        ))}
                                    </div>

                                    {[0, 1, 2].map(s => (
                                        <label key={s} className="flex items-center gap-2.5 py-2 cursor-pointer">
                                            <input type="checkbox"
                                                checked={(filterStops[activeLegFilter] || []).includes(s)}
                                                onChange={() => toggleStopFilter(activeLegFilter, s)}
                                                className="w-4 h-4 rounded border-[#D4AF37]/40 bg-[#021A14] text-[#D4AF37] accent-[#D4AF37]" />
                                            <span className="text-sm text-[#C7D6CF]">{s === 0 ? 'Non Stop' : `${s} Stop${s > 1 ? 's' : ''}`}</span>
                                        </label>
                                    ))}
                                </div>

                                <div className="mb-6 border-t border-[#D4AF37]/15 pt-4">
                                    <h4 className="text-xs font-black text-[#D4AF37] uppercase tracking-widest mb-3">Base Fares</h4>
                                    {cheapestPerLeg.map((cheapest, idx) => (
                                        <div key={idx} className="flex items-center justify-between text-xs text-[#C7D6CF] mb-1.5">
                                            <span>Leg {idx + 1} from</span>
                                            <span className="font-bold text-[#F3E5AB]">
                                                {cheapest ? convertPrice(cheapest.price, cheapest.currency) : '--'}
                                            </span>
                                        </div>
                                    ))}
                                </div>

                                <div className="mb-6 border-t border-[#D4AF37]/15 pt-4">
                                    <h4 className="text-xs font-black text-[#D4AF37] uppercase tracking-widest mb-3">Departure Windows</h4>
                                    {legs.map((_, idx) => (
                                        <div key={idx} className="mb-3">
                                            <div className="text-[10px] font-bold text-[#C7D6CF] mb-1 uppercase">Leg {idx + 1}</div>
                                            <div className="flex items-center justify-between text-[10px] text-[#C7D6CF]/60">
                                                <span>00:00</span>
                                                <span>23:59</span>
                                            </div>
                                            <div className="w-full h-1.5 bg-gradient-to-r from-[#064E3B] via-[#D4AF37] to-[#064E3B] rounded-full mt-1" />
                                        </div>
                                    ))}
                                </div>

                                <div className="border-t border-[#D4AF37]/15 pt-4">
                                    <div className="flex items-center justify-between mb-3">
                                        <h4 className="text-xs font-black text-[#D4AF37] uppercase tracking-widest">Carriers</h4>
                                        <div className="flex gap-2">
                                            <button onClick={() => setFilterAirlines(allAirlines)} className="text-[10px] text-[#F3E5AB] font-bold hover:underline">All</button>
                                            <span className="text-[#D4AF37]/30">|</span>
                                            <button onClick={() => setFilterAirlines([])} className="text-[10px] text-[#C7D6CF] font-bold hover:underline">Clear</button>
                                        </div>
                                    </div>
                                    <div className="space-y-0.5 max-h-[200px] overflow-y-auto">
                                        {allAirlines.map(code => {
                                            const minPrice = legResults.flatMap(r => r).filter(f => f.airlineCode === code)
                                                .reduce((min, f) => Math.min(min, parseFloat(f.price)), Infinity);
                                            const priceCurr = legResults.flatMap(r => r).find(f => f.airlineCode === code)?.currency || 'GBP';
                                            return (
                                                <label key={code} className="flex items-center gap-2.5 py-2 cursor-pointer">
                                                    <input type="checkbox"
                                                        checked={filterAirlines.includes(code)}
                                                        onChange={() => toggleAirlineFilter(code)}
                                                        className="w-4 h-4 rounded border-[#D4AF37]/40 bg-[#021A14] text-[#D4AF37] accent-[#D4AF37]" />
                                                    <div className="flex-1 flex items-center justify-between min-w-0">
                                                        <span className="text-sm text-[#C7D6CF] font-medium truncate">{COMMON_AIRLINES[code] || code}</span>
                                                        <span className="text-xs text-[#D4AF37] font-bold shrink-0 ml-2">
                                                            {minPrice < Infinity ? convertPrice(minPrice.toFixed(2), priceCurr) : ''}
                                                        </span>
                                                    </div>
                                                </label>
                                            );
                                        })}
                                    </div>
                                </div>
                            </div>
                        </aside>

                        {/* ═══ MAIN RESULTS ═══ */}
                        <div className="flex-1 min-w-0 pb-32">
                            <div className="flex overflow-x-auto gap-2.5 mb-5 pb-2 scrollbar-hide">
                                {legs.map((leg, idx) => {
                                    const isSelected = activeTab === idx;
                                    const hasSelection = !!selectedFlights[idx];
                                    return (
                                        <button
                                            key={idx}
                                            onClick={() => { setActiveTab(idx); setActiveLegFilter(idx); }}
                                            className={`shrink-0 flex items-center gap-3 px-5 py-3 rounded-2xl border transition-all ${isSelected
                                                ? 'bg-[#D4AF37] border-[#D4AF37] text-[#021A14] shadow-lg'
                                                : 'editorial-card text-[#FBF8F1] hover:border-[#D4AF37]/50'
                                                }`}
                                        >
                                            <div className={`w-8 h-8 flex items-center justify-center rounded-full font-black text-xs ${isSelected ? 'bg-[#021A14] text-[#D4AF37]' : hasSelection ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40' : 'bg-[#021A14] text-[#C7D6CF]'}`}>
                                                {hasSelection && !isSelected ? '✓' : idx + 1}
                                            </div>
                                            <div className="text-left min-w-[120px]">
                                                <div className={`text-[10px] font-bold uppercase tracking-wider mb-0.5 ${isSelected ? 'text-[#021A14]/80' : 'text-[#C7D6CF]/70'}`}>
                                                    Leg {idx + 1} • {leg.date}
                                                </div>
                                                <div className="text-sm font-black flex items-center gap-1.5">
                                                    <span>{leg.origin}</span>
                                                    <span className={isSelected ? 'text-[#021A14]' : 'text-[#D4AF37]'}>→</span>
                                                    <span>{leg.destination}</span>
                                                </div>
                                            </div>
                                        </button>
                                    );
                                })}
                            </div>

                            <div className="grid grid-cols-3 gap-3 mb-5">
                                <button onClick={() => setSortMode('price')}
                                    className={`p-4 rounded-2xl border transition-all text-left ${sortMode === 'price'
                                        ? 'bg-[#D4AF37] border-[#D4AF37] text-[#021A14] shadow-md'
                                        : 'editorial-card text-[#FBF8F1] hover:border-[#D4AF37]/50'}`}>
                                    <div className={`text-xs font-black uppercase tracking-wider mb-0.5 ${sortMode === 'price' ? 'text-[#021A14]' : 'text-[#D4AF37]'}`}>Cheapest</div>
                                    <div className={`text-sm font-bold ${sortMode === 'price' ? 'text-[#021A14]/85' : 'text-[#C7D6CF]'}`}>
                                        {cheapestPerLeg[activeTab] ? `from ${convertPrice(cheapestPerLeg[activeTab]!.price, cheapestPerLeg[activeTab]!.currency)}` : '--'}
                                    </div>
                                </button>
                                <button onClick={() => setSortMode('fastest')}
                                    className={`p-4 rounded-2xl border transition-all text-left ${sortMode === 'fastest'
                                        ? 'bg-[#D4AF37] border-[#D4AF37] text-[#021A14] shadow-md'
                                        : 'editorial-card text-[#FBF8F1] hover:border-[#D4AF37]/50'}`}>
                                    <div className={`text-xs font-black uppercase tracking-wider mb-0.5 ${sortMode === 'fastest' ? 'text-[#021A14]' : 'text-[#D4AF37]'}`}>Quickest</div>
                                    <div className={`text-sm font-bold ${sortMode === 'fastest' ? 'text-[#021A14]/85' : 'text-[#C7D6CF]'}`}>
                                        {fastestPerLeg[activeTab] ? `${formatDuration(fastestPerLeg[activeTab]!.durationMinutes)}` : '--'}
                                    </div>
                                </button>
                                <button onClick={() => setSortMode('smart')}
                                    className={`p-4 rounded-2xl border transition-all text-left ${sortMode === 'smart'
                                        ? 'bg-[#D4AF37] border-[#D4AF37] text-[#021A14] shadow-md'
                                        : 'editorial-card text-[#FBF8F1] hover:border-[#D4AF37]/50'}`}>
                                    <div className={`text-xs font-black uppercase tracking-wider mb-0.5 ${sortMode === 'smart' ? 'text-[#021A14]' : 'text-[#D4AF37]'}`}>Curated</div>
                                    <div className={`text-sm font-bold ${sortMode === 'smart' ? 'text-[#021A14]/85' : 'text-[#C7D6CF]'}`}>Best balance</div>
                                </button>
                            </div>

                            {sortedPerLeg[activeTab] && sortedPerLeg[activeTab].length > 0 ? (
                                <div className="space-y-4">
                                    {sortedPerLeg[activeTab].map((flight, idx) => {
                                        const isSelected = selectedFlights[activeTab]?.flightNumbers === flight.flightNumbers;
                                        const cardKey = flight.flightNumbers + idx;

                                        return (
                                            <div key={cardKey}
                                                className={`editorial-card rounded-3xl overflow-hidden transition-all ${isSelected
                                                    ? 'border-[#D4AF37] ring-1 ring-[#D4AF37] shadow-2xl'
                                                    : 'hover:border-[#D4AF37]/50'
                                                    }`}>

                                                <div className={`px-6 pt-5 pb-3 flex items-center justify-between border-b ${isSelected ? 'border-[#D4AF37]/30 bg-[#D4AF37]/10' : 'border-[#D4AF37]/15'}`}>
                                                    <div className="flex items-center gap-4">
                                                        <button
                                                            onClick={() => {
                                                                const newSel = [...selectedFlights];
                                                                newSel[activeTab] = flight;
                                                                setSelectedFlights(newSel);
                                                            }}
                                                            className={`w-6 h-6 rounded-full border-2 flex items-center justify-center transition-colors ${isSelected ? 'border-[#D4AF37] bg-[#D4AF37]' : 'border-[#D4AF37]/50 hover:border-[#D4AF37]'}`}
                                                        >
                                                            {isSelected && <div className="w-2.5 h-2.5 bg-[#021A14] rounded-full" />}
                                                        </button>
                                                        <div className="flex items-baseline gap-2">
                                                            <span className="font-serif text-3xl font-bold text-[#F3E5AB]">
                                                                {convertPrice(flight.price, flight.currency)}
                                                            </span>
                                                            <span className="text-xs text-[#C7D6CF]/70">for this leg</span>
                                                        </div>
                                                    </div>
                                                    <span className="text-[11px] text-emerald-300 font-bold bg-emerald-500/15 border border-emerald-500/30 px-3 py-1 rounded-full">
                                                        ✓ Check-in baggage
                                                    </span>
                                                </div>

                                                <div className="px-6 py-5 flex items-center gap-4 cursor-pointer" onClick={() => {
                                                    const newSel = [...selectedFlights];
                                                    newSel[activeTab] = flight;
                                                    setSelectedFlights(newSel);
                                                }}>
                                                    <div className="shrink-0 w-12 h-12 rounded-xl overflow-hidden bg-white border border-[#D4AF37]/25 shadow-sm p-1 flex items-center justify-center relative">
                                                        {flight.airlineCode ? (
                                                            <img
                                                                src={`https://images.kiwi.com/airlines/64/${flight.airlineCode}.png`}
                                                                alt={flight.airlineCode}
                                                                className="w-full h-full object-contain"
                                                                onError={(e) => {
                                                                    const t = e.target as HTMLImageElement;
                                                                    t.style.display = 'none';
                                                                    if (t.nextElementSibling) (t.nextElementSibling as HTMLElement).style.display = 'flex';
                                                                }}
                                                            />
                                                        ) : null}
                                                        <div className="w-full h-full rounded-lg flex items-center justify-center text-white text-[9px] font-bold absolute inset-0 m-0.5"
                                                            style={{ backgroundColor: airlineColor(flight.airlineCode), display: (!flight.airlineCode ? 'flex' : 'none') }}>
                                                            {flight.airlineCode || '??'}
                                                        </div>
                                                    </div>

                                                    <div className="w-28 shrink-0">
                                                        <div className="font-serif text-2xl font-bold text-[#FBF8F1]">{flight.departureTime || '--:--'}</div>
                                                        <div className="text-xs text-[#D4AF37] font-bold">{flight.origin}</div>
                                                    </div>

                                                    <div className="flex-1 flex flex-col items-center min-w-0">
                                                        <span className="text-xs text-[#C7D6CF] font-medium">{flight.duration || '--'}</span>
                                                        <div className="w-full max-w-[200px] flex items-center gap-0.5 my-1.5">
                                                            <div className="flex-1 h-px bg-[#D4AF37]/30" />
                                                            {flight.stops === 0 ? (
                                                                <div className="w-2.5 h-2.5 rounded-full bg-emerald-400" />
                                                            ) : (
                                                                Array.from({ length: flight.stops }).map((_, i) => (
                                                                    <React.Fragment key={i}>
                                                                        <div className="w-2.5 h-2.5 rounded-full bg-[#D4AF37]" />
                                                                        <div className="flex-1 h-px bg-[#D4AF37]/30" />
                                                                    </React.Fragment>
                                                                ))
                                                            )}
                                                            <div className="flex-1 h-px bg-[#D4AF37]/30" />
                                                        </div>
                                                        <span className={`text-xs font-bold ${flight.stops === 0 ? 'text-emerald-400' : 'text-[#F3E5AB]'}`}>
                                                            {flight.stops === 0 ? 'Non Stop' : `${flight.stops} Stop${flight.stops > 1 ? 's' : ''}`}
                                                        </span>
                                                    </div>

                                                    <div className="w-28 shrink-0 text-right">
                                                        <div className="font-serif text-2xl font-bold text-[#FBF8F1]">{flight.arrivalTime || '--:--'}</div>
                                                        <div className="text-xs text-[#D4AF37] font-bold">
                                                            {flight.destination}
                                                            {flight.stopCities?.length > 0 && (
                                                                <span className="text-[#C7D6CF]/70"> via {flight.stopCities.join(', ')}</span>
                                                            )}
                                                        </div>
                                                    </div>
                                                </div>

                                                <div className="px-6 py-3 border-t border-[#D4AF37]/15 flex items-center justify-between bg-[#021A14]/60">
                                                    <button
                                                        onClick={(e) => { e.stopPropagation(); setShowDetails(prev => ({ ...prev, [cardKey]: !prev[cardKey] })); }}
                                                        className="text-xs text-[#D4AF37] font-black uppercase tracking-widest hover:text-[#F3E5AB] flex items-center gap-1.5">
                                                        <span>{showDetails[cardKey] ? 'Hide Segment Details ▴' : 'Segment Details ▾'}</span>
                                                    </button>
                                                </div>

                                                {showDetails[cardKey] && (
                                                    <div className="border-t border-[#D4AF37]/20 bg-[#021A14]/90 p-5">
                                                        <div className="text-xs font-bold text-[#D4AF37] uppercase tracking-widest mb-3 flex items-center gap-2">
                                                            <span className="bg-[#D4AF37] text-[#021A14] px-2.5 py-0.5 rounded-md text-[10px] font-black">LEG {activeTab + 1}</span>
                                                            <span className="text-[#FBF8F1]">{flight.origin} → {flight.destination}</span>
                                                            <div className="h-px flex-1 bg-[#D4AF37]/20" />
                                                            <span className="text-[#C7D6CF]">{flight.flightNumbers}</span>
                                                        </div>
                                                        {flight.segments && flight.segments.map((seg: any, si: number) => (
                                                            <div key={si} className="flex items-start gap-4 mb-2">
                                                                <div className="flex flex-col items-center pt-1">
                                                                    <div className="w-8 h-8 rounded-lg flex items-center justify-center bg-white border border-[#D4AF37]/30 shadow-sm p-0.5 overflow-hidden relative">
                                                                        {seg.carrier ? (<img src={`https://images.kiwi.com/airlines/64/${seg.carrier}.png`} alt={seg.carrier} className="w-full h-full object-contain"
                                                                            onError={(e) => { const target = e.target as HTMLImageElement; target.style.display = 'none'; if (target.nextElementSibling) (target.nextElementSibling as HTMLElement).style.display = 'flex'; }} />) : null}
                                                                        <div className="w-full h-full rounded-md flex items-center justify-center text-white text-[9px] font-bold absolute inset-0 m-0.5"
                                                                            style={{ backgroundColor: airlineColor(seg.carrier), display: (!seg.carrier ? 'flex' : 'none') }}>{seg.carrier}</div>
                                                                    </div>
                                                                    {si !== (flight.segments?.length || 0) - 1 && <div className="w-0.5 h-10 bg-[#D4AF37]/25 my-1 rounded-full" />}
                                                                </div>
                                                                <div className="flex-1 bg-[#03281E] border border-[#D4AF37]/20 rounded-xl p-3">
                                                                    <div className="flex items-center justify-between mb-2">
                                                                        <div className="text-xs text-[#C7D6CF] font-medium"><span className="font-bold text-[#FBF8F1]">{COMMON_AIRLINES[seg.carrier] || seg.carrier}</span> {seg.flightNumber} • {seg.aircraft || 'Jetliner'}</div>
                                                                        <div className="text-[10px] text-[#D4AF37] font-bold">{seg.duration || ''}</div>
                                                                    </div>
                                                                    <div className="grid grid-cols-2 gap-4">
                                                                        <div><div className="font-serif text-base font-bold text-[#FBF8F1]">{seg.departureTime}</div><div className="text-[11px] text-[#C7D6CF]/75 mt-0.5">{seg.origin}{seg.originTerminal ? `, Terminal ${seg.originTerminal}` : ''}</div></div>
                                                                        <div className="text-right"><div className="font-serif text-base font-bold text-[#FBF8F1]">{seg.arrivalTime}</div><div className="text-[11px] text-[#C7D6CF]/75 mt-0.5">{seg.destination}{seg.destinationTerminal ? `, Terminal ${seg.destinationTerminal}` : ''}</div></div>
                                                                    </div>
                                                                </div>
                                                            </div>
                                                        ))}
                                                    </div>
                                                )}
                                            </div>
                                        );
                                    })}
                                </div>
                            ) : (
                                <div className="mt-12 text-center editorial-card rounded-3xl p-12">
                                    <span className="text-4xl mb-4 block">✈️</span>
                                    <p className="font-serif text-2xl font-bold text-[#FBF8F1] mb-2">No flights found</p>
                                    <p className="text-sm text-[#C7D6CF] max-w-sm mx-auto">Try adjusting your search criteria, dates, or nearby airports.</p>
                                    <button onClick={() => navigate('/multicity')} className="mt-6 text-xs font-black uppercase tracking-widest px-6 py-3 bg-[#D4AF37] text-[#021A14] rounded-xl hover:bg-[#c49b2a] transition">New Search</button>
                                </div>
                            )}
                        </div>
                    </div>
                )}
            </main>

            {/* ═══ STICKY BOTTOM BAR ═══ */}
            {selectedFlights.some(Boolean) && (
                <div className="fixed bottom-0 left-0 right-0 bg-[#01130E]/95 backdrop-blur-xl text-white shadow-[0_-10px_30px_rgba(0,0,0,0.5)] z-50 border-t border-[#D4AF37]/30">
                    <div className="max-w-7xl mx-auto px-4 md:px-6 h-20 md:h-24 flex items-center justify-between gap-4">
                        <div className="flex items-center gap-3 md:gap-6 overflow-x-auto min-w-0 pb-1 scrollbar-hide flex-1">
                            {legs.map((leg, idx) => {
                                const sel = selectedFlights[idx];
                                const isCurrent = activeTab === idx;
                                return (
                                    <div key={idx} className={`flex items-center gap-3 md:gap-4 shrink-0 px-3 py-2 rounded-xl transition-colors ${isCurrent ? 'bg-[#03281E] ring-1 ring-[#D4AF37]/40' : ''}`}>
                                        <div className="flex flex-col">
                                            <div className="flex items-center gap-1.5 text-sm md:text-base font-bold text-[#FBF8F1]">
                                                <span>{leg.origin}</span>
                                                <span className="text-[#D4AF37]">→</span>
                                                <span>{leg.destination}</span>
                                            </div>
                                            <div className="text-[10px] md:text-xs font-medium text-[#C7D6CF]/60">{leg.date}</div>
                                        </div>
                                        <div className="flex flex-col items-end border-l border-[#D4AF37]/20 pl-3 md:pl-4">
                                            {sel ? (
                                                <>
                                                    <span className="text-xs md:text-sm font-black text-[#D4AF37]">{convertPrice(sel.price, sel.currency)}</span>
                                                    <span className="text-[9px] text-[#C7D6CF]/70 uppercase">{sel.airlineCode}</span>
                                                </>
                                            ) : (
                                                <span className="text-xs italic text-[#C7D6CF]/50">Select flight</span>
                                            )}
                                        </div>
                                    </div>
                                );
                            })}
                        </div>

                        <div className="flex items-center gap-6 shrink-0 border-l border-[#D4AF37]/20 pl-4 md:pl-6 ml-auto">
                            <div className="flex-col items-end hidden md:flex">
                                <span className="text-[10px] text-[#D4AF37] uppercase tracking-widest font-black mb-0.5">Total Trip Cost</span>
                                <span className="font-serif text-3xl font-bold text-[#F3E5AB]">
                                    {convertPrice(
                                        selectedFlights.reduce((sum, f) => sum + (f ? parseFloat(f.price) : 0), 0).toFixed(2),
                                        selectedFlights.find(Boolean)?.currency || 'GBP'
                                    )}
                                </span>
                            </div>

                            {activeTab < legs.length - 1 ? (
                                <button
                                    onClick={() => { setActiveTab(activeTab + 1); setActiveLegFilter(activeTab + 1); }}
                                    className="px-6 md:px-8 py-3 bg-[#064E3B] border border-[#D4AF37]/40 hover:bg-[#047857] text-[#F3E5AB] font-black text-xs uppercase tracking-widest rounded-xl transition-all flex items-center gap-2 whitespace-nowrap"
                                >
                                    Next Leg <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" /></svg>
                                </button>
                            ) : (
                                <button
                                    onClick={() => {
                                        if (selectedFlights.some(f => !f)) {
                                            alert("Please select a flight for all legs.");
                                        } else {
                                            navigate('/book', { state: { flight: selectedFlights[0], isMulticity: true, allLegs: selectedFlights } });
                                        }
                                    }}
                                    className="px-6 md:px-10 py-3 bg-[#D4AF37] hover:bg-[#c49b2a] text-[#021A14] font-black text-xs uppercase tracking-widest rounded-xl shadow-lg transition-all whitespace-nowrap"
                                >
                                    Book Itinerary
                                </button>
                            )}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
