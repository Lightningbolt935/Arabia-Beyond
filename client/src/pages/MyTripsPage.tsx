import { useState, useEffect, useRef } from 'react';
import { useAppSettings } from '../context/AppSettings';
import { useAuth } from '../context/AuthContext';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, User, Search, Map, Calendar, ArrowRight, Plane, Download, Trash2 } from 'lucide-react';
import ETicket from '../components/ETicket';
import html2canvas from 'html2canvas';
import jsPDF from 'jspdf';

type Tab = 'hotels' | 'flights';

interface SavedBooking {
    pnr: string;
    orderId: string;
    bookingDate: string;
    paymentMethod: string;
    totalPrice: string;
    flight: any;
    returnFlight?: any;
    passenger: any[];
    contact: any;
    cancellationPlan: string;
    isRoundTrip: boolean;
    isMulticity: boolean;
    allLegs: any[] | null;
    createdAt: string;
}

export default function MyTripsPage() {
    const { language } = useAppSettings();
    const { user } = useAuth();
    const navigate = useNavigate();
    const [activeTab, setActiveTab] = useState<Tab>('flights');
    const [lastName, setLastName] = useState('');
    const [confirmationCode, setConfirmationCode] = useState('');
    const [bookings, setBookings] = useState<SavedBooking[]>([]);
    const [searchedBookings, setSearchedBookings] = useState<SavedBooking[]>([]);
    const [generatingPnr, setGeneratingPnr] = useState<string | null>(null);
    const [ticketNumbersMap, setTicketNumbersMap] = useState<Record<string, string[]>>({});

    // Refs for hidden e-ticket rendering
    const ticketRefs = useRef<Record<string, HTMLDivElement | null>>({});

    useEffect(() => {
        loadBookings();
    }, []);

    const loadBookings = () => {
        try {
            const stored = JSON.parse(localStorage.getItem('ab_bookings') || '[]');
            setBookings(stored);
        } catch { setBookings([]); }
    };

    const deleteBooking = (pnr: string) => {
        try {
            const updated = bookings.filter(b => b.pnr !== pnr);
            localStorage.setItem('ab_bookings', JSON.stringify(updated));
            setBookings(updated);
        } catch { /* ignore */ }
    };

    const handleDownloadTicket = async (booking: SavedBooking) => {
        const el = ticketRefs.current[booking.pnr];
        if (!el) return;
        try {
            setGeneratingPnr(booking.pnr);

            // Fetch real ticket data from Amadeus Backend
            try {
                const res = await fetch(`http://localhost:5000/api/amadeus/ticket/${booking.pnr}`);
                const data = await res.json();
                if (data.success && data.ticketNumbers) {
                    setTicketNumbersMap(prev => ({ ...prev, [booking.pnr]: data.ticketNumbers }));
                }
            } catch (err) {
                console.error("Failed to fetch Amadeus tickets:", err);
            }

            // Wait for React to re-render the hidden component with the real ticket numbers
            await new Promise(r => setTimeout(r, 500));
            const canvas = await html2canvas(el, { scale: 2, useCORS: true, backgroundColor: '#ffffff' });
            const imgData = canvas.toDataURL('image/png');
            const pdf = new jsPDF('p', 'mm', 'a4');
            const pdfWidth = pdf.internal.pageSize.getWidth();
            const pdfHeight = (canvas.height * pdfWidth) / canvas.width;
            pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, pdfHeight);
            pdf.save(`Arabia_Beyond_E-Ticket_${booking.pnr}.pdf`);
        } catch (err) {
            console.error('Failed to generate E-Ticket PDF', err);
            alert('Failed to generate PDF. Please try again.');
        } finally {
            setGeneratingPnr(null);
        }
    };

    const getHoursUntilDeparture = (departureDateStr?: string) => {
        if (!departureDateStr) return 0;
        const depDate = new Date(departureDateStr);
        if (isNaN(depDate.getTime())) return 0;
        return (depDate.getTime() - Date.now()) / (1000 * 60 * 60);
    };

    const formatIssuanceDate = (isoStr?: string | null) => {
        if (!isoStr) return 'within 96 hours';
        return new Date(isoStr).toLocaleString('en-GB', {
            day: '2-digit', month: 'short', year: 'numeric',
            hour: '2-digit', minute: '2-digit',
        });
    };

    const handleSearch = (e: React.FormEvent) => {
        e.preventDefault();
        // Try to find booking by confirmation code (PNR)
        try {
            const allBookings: SavedBooking[] = JSON.parse(localStorage.getItem('ab_bookings') || '[]');
            const found = allBookings.filter(b =>
                b.pnr.toUpperCase() === confirmationCode.toUpperCase() &&
                b.passenger?.some((p: any) => p.lastName?.toUpperCase() === lastName.toUpperCase())
            );
            if (found.length > 0) {
                setSearchedBookings(found);
            } else {
                alert('No booking found with the given details. Please check your last name and confirmation code.');
            }
        } catch { /* ignore */ }
    };

    const upcomingBookings = bookings.filter(b => b.flight);

    return (
        <div className={`min-h-screen bg-[#021A14] arabian-lattice text-[#FBF8F1] flex flex-col relative ${language === 'ar' ? 'dir-rtl' : ''}`}>
            {/* Ambient Desert Night Glow */}
            <div className="fixed inset-0 z-0 pointer-events-none bg-[radial-gradient(ellipse_at_top,_rgba(212,175,55,0.08),_transparent_55%)]" />
            
            {/* Rest of the content */}
            {/* Header */}
            <header className="bg-[#021A14]/95 backdrop-blur-md border-b border-[#D4AF37]/20 sticky top-0 z-40 shadow-lg transition-all duration-300 h-16">
                <div className="max-w-7xl mx-auto px-4 md:px-6 h-full flex items-center justify-between relative">
                    <Link to="/" className="flex items-center px-3 py-1 rounded-xl bg-[#03281E] border border-[#D4AF37]/30 shadow-sm hover:scale-[1.03] transition-transform">
                        <img
                            src="/arabia-beyond-logo.png"
                            alt="Arabia Beyond"
                            className="h-10 w-auto object-contain cursor-pointer"
                        />
                    </Link>
                    <div className="flex items-center gap-4 ml-auto">
                        <span className="text-sm font-medium text-[#C7D6CF] hidden sm:inline-block">Need help?</span>
                        {user ? (
                            <Link to="/auth" className="flex items-center gap-2 text-sm font-medium text-[#FBF8F1] hover:text-[#D4AF37] transition-colors px-4 py-2 rounded-full border border-[#D4AF37]/30 shadow-sm bg-[#03281E] hover:bg-[#064E3B]/60">
                                <div className="w-8 h-8 rounded-full bg-[#021A14] flex items-center justify-center border border-[#D4AF37]/30 overflow-hidden text-[#D4AF37] shrink-0">
                                    <User className="w-4 h-4" />
                                </div>
                                <span className="hidden sm:block">My Account</span>
                            </Link>
                        ) : (
                            <Link to="/auth" className="flex items-center gap-2 text-sm font-semibold text-[#021A14] transition-colors bg-[#D4AF37] px-5 py-2.5 rounded-full hover:bg-[#F3E5AB] shadow-sm">
                                <div className="w-6 h-6 rounded-full bg-[#021A14]/15 flex items-center justify-center">
                                    <User className="w-3.5 h-3.5 text-[#021A14]" />
                                </div>
                                Sign In
                            </Link>
                        )}
                    </div>
                </div>
            </header>

            <main className="flex-1 w-full max-w-5xl mx-auto px-4 md:px-6 py-10 md:py-16 relative z-10">
                <div className="editorial-card rounded-[40px] border-[#D4AF37]/30 p-6 sm:p-10 md:p-14 shadow-2xl overflow-hidden">
                    <div className="mb-12">
                        <button
                            onClick={() => navigate('/')}
                            className="flex items-center gap-3 px-5 py-2.5 bg-[#021A14] hover:bg-[#D4AF37] text-[#F3E5AB] hover:text-[#021A14] font-black text-[10px] uppercase tracking-[0.2em] rounded-full transition-all border border-[#D4AF37]/30 mb-10 group"
                        >
                            <svg
                                width="18"
                                height="14"
                                viewBox="0 0 18 14"
                                fill="none"
                                xmlns="http://www.w3.org/2000/svg"
                                className="group-hover:-translate-x-1.5 transition-transform duration-300 ease-out"
                            >
                                <path d="M1 7H17M1 7L7 1M1 7L7 13" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                            </svg>
                            <span>Back to Search</span>
                        </button>
                        <span className="text-[10px] font-black uppercase tracking-[0.28em] text-[#D4AF37] block mb-2">✦ Reservation Ledger</span>
                        <h1 className="text-4xl md:text-6xl font-serif font-bold text-[#FBF8F1] tracking-tight leading-tight">
                            {user ? 'My Voyages' : 'Locate Reservation'}
                        </h1>
                        {user && (
                            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mt-4">
                                <p className="text-[#C7D6CF] text-base max-w-xl">Access boarding credentials, scheduled departures, and AI-extracted tickets.</p>

                                <div className="relative group">
                                    <input
                                        type="file"
                                        accept="image/*,application/pdf"
                                        className="absolute inset-0 opacity-0 cursor-pointer z-10"
                                        onChange={async (e) => {
                                            const file = e.target.files?.[0];
                                            if (!file) return;
                                            try {
                                                const reader = new FileReader();
                                                reader.onload = async () => {
                                                    const base64 = reader.result as string;
                                                    const res = await fetch('/api/receipts/extract', {
                                                        method: 'POST',
                                                        headers: { 'Content-Type': 'application/json' },
                                                        body: JSON.stringify({ base64Data: base64, mimeType: file.type })
                                                    });
                                                    const data = await res.json();
                                                    if (data.pnr) {
                                                        const updated = [data, ...bookings];
                                                        localStorage.setItem('ab_bookings', JSON.stringify(updated));
                                                        setBookings(updated);
                                                        alert('✨ AI Magic: Booking extracted and added to your trips!');
                                                    }
                                                };
                                                reader.readAsDataURL(file);
                                            } catch (err) {
                                                alert('Failed to process receipt. Please try again.');
                                            }
                                        }}
                                    />
                                    <div className="bg-[#021A14] text-[#FBF8F1] px-6 py-3 rounded-2xl flex items-center gap-3 shadow-xl hover:border-[#D4AF37] transition-all border border-[#D4AF37]/35">
                                        <div className="w-8 h-8 bg-[#D4AF37]/15 border border-[#D4AF37]/30 rounded-lg flex items-center justify-center">
                                            <span className="animate-pulse text-base">✨</span>
                                        </div>
                                        <div className="text-left">
                                            <div className="text-[10px] font-black uppercase tracking-wider text-[#D4AF37]">Receipt Vision AI</div>
                                            <div className="text-sm font-bold">Import from Ticket</div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>

                    {user ? (
                        upcomingBookings.length === 0 ? (
                            <div className="bg-[#021A14]/75 border border-[#D4AF37]/20 rounded-3xl p-10 md:p-16 text-center">
                                <div className="w-20 h-20 bg-[#03281E] border border-[#D4AF37]/30 rounded-full flex items-center justify-center mx-auto mb-6">
                                    <Map className="w-10 h-10 text-[#D4AF37]" />
                                </div>
                                <h2 className="text-2xl md:text-3xl font-serif font-bold text-[#FBF8F1] mb-3">No upcoming voyages</h2>
                                <p className="text-[#C7D6CF] text-sm max-w-md mx-auto mb-8 leading-relaxed">
                                    Your itinerary ledger is currently open. Begin composing a Saudi domestic or global journey below.
                                </p>
                                <button
                                    onClick={() => navigate('/')}
                                    className="inline-flex items-center gap-2 px-8 py-4 bg-[#D4AF37] hover:bg-[#c49b2a] text-[#021A14] font-black text-xs uppercase tracking-[0.2em] rounded-2xl transition-all shadow-lg"
                                >
                                    <Calendar className="w-4 h-4" />
                                    Explore Journeys
                                </button>
                            </div>
                        ) : (
                            <div className="space-y-6">
                                {upcomingBookings.map((booking) => {
                                    const f = booking.flight;
                                    const pax = Array.isArray(booking.passenger) ? booking.passenger : [booking.passenger].filter(Boolean);
                                    return (
                                        <div key={booking.pnr} className="bg-[#021A14]/85 border border-[#D4AF37]/30 shadow-xl rounded-3xl overflow-hidden hover:border-[#D4AF37]/60 transition-all duration-300">
                                            <div className="bg-gradient-to-r from-[#021A14] to-[#064E3B] border-b border-[#D4AF37]/20 px-6 py-4 flex items-center justify-between">
                                                <div className="flex items-center gap-3">
                                                    <span className="text-[#F3E5AB] font-mono font-bold text-sm">PNR: {booking.pnr}</span>
                                                    <span className="bg-emerald-500/20 text-emerald-300 text-[10px] uppercase font-black px-2.5 py-0.5 rounded-full border border-emerald-500/35">Confirmed</span>
                                                </div>
                                                <div className="text-[#C7D6CF]/70 text-xs font-bold">{new Date(booking.bookingDate).toLocaleDateString()}</div>
                                            </div>

                                            <div className="p-6">
                                                <div className="flex items-center justify-between gap-4 mb-6">
                                                    <div className="flex items-center gap-4">
                                                        <div className="w-12 h-12 bg-white rounded-xl flex items-center justify-center p-1.5 border border-[#D4AF37]/25 shrink-0">
                                                            <img src={`https://images.kiwi.com/airlines/64/${f.airlineCode}.png`} alt={f.airlineCode} className="w-full h-full object-contain"
                                                                onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }} />
                                                        </div>
                                                        <div>
                                                            <div className="text-xs font-bold text-[#D4AF37] uppercase tracking-wider">{f.airline || f.airlineCode}</div>
                                                            <div className="text-base font-black text-[#FBF8F1]">{f.flightNumbers}</div>
                                                        </div>
                                                    </div>
                                                    <div className="text-right">
                                                        <div className="font-serif text-3xl font-bold text-[#F3E5AB]">{f.price} {f.currency}</div>
                                                        <div className="text-[10px] text-[#C7D6CF]/70 font-bold uppercase tracking-widest">Total Settled</div>
                                                    </div>
                                                </div>

                                                <div className="bg-[#03281E] rounded-2xl p-5 border border-[#D4AF37]/20 flex items-center justify-between">
                                                    <div className="flex flex-col">
                                                        <span className="font-serif text-3xl font-bold text-[#FBF8F1] leading-tight">{f.origin}</span>
                                                        <span className="text-xs font-bold text-[#D4AF37] uppercase tracking-widest">{f.departureTime}</span>
                                                    </div>
                                                    <div className="flex flex-col items-center flex-1 px-8">
                                                        <div className="w-full border-t border-dashed border-[#D4AF37]/35 relative mb-2">
                                                            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-[#03281E] px-3 py-0.5 text-base text-[#D4AF37]">✈</div>
                                                        </div>
                                                        <span className="text-[10px] font-bold text-[#C7D6CF]/70 uppercase tracking-[0.25em]">{f.duration}</span>
                                                    </div>
                                                    <div className="flex flex-col text-right">
                                                        <span className="font-serif text-3xl font-bold text-[#FBF8F1] leading-tight">{f.destination}</span>
                                                        <span className="text-xs font-bold text-[#D4AF37] uppercase tracking-widest">{f.arrivalTime}</span>
                                                    </div>
                                                </div>

                                                <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
                                                    <div className="flex items-center gap-3">
                                                        <div className="flex -space-x-2">
                                                            {pax.map((p: any, i: number) => (
                                                                <div key={i} className="w-9 h-9 rounded-full bg-[#D4AF37] text-[#021A14] border-2 border-[#021A14] flex items-center justify-center text-xs font-black shadow-sm" title={`${p.firstName} ${p.lastName}`}>
                                                                    {p.firstName?.[0]}{p.lastName?.[0]}
                                                                </div>
                                                            ))}
                                                        </div>
                                                        <span className="text-sm font-bold text-[#C7D6CF] ml-1">
                                                            {pax.length} Guest{pax.length > 1 ? 's' : ''}
                                                        </span>
                                                    </div>
                                                    {booking.pnr === 'QUEUED' ? (
                                                        <div className="bg-[#03281E] border border-[#D4AF37]/35 px-5 py-2.5 rounded-xl flex items-center gap-3">
                                                            <svg className="w-4 h-4 text-[#D4AF37] shrink-0 animate-pulse" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                                                            <div className="text-left">
                                                                <div className="text-xs font-bold text-[#F3E5AB]">Ticket Issuing</div>
                                                                <div className="text-[10px] text-[#C7D6CF]/75">Ready by {formatIssuanceDate((booking as any).scheduledIssuanceAt)}</div>
                                                            </div>
                                                        </div>
                                                    ) : getHoursUntilDeparture(f.departureDate) <= 96 ? (
                                                        <button
                                                            onClick={() => handleDownloadTicket(booking)}
                                                            disabled={generatingPnr === booking.pnr}
                                                            className="flex items-center gap-2 px-6 py-3 bg-[#D4AF37] hover:bg-[#c49b2a] text-[#021A14] rounded-xl font-black text-xs uppercase tracking-widest transition-all shadow-lg disabled:opacity-50"
                                                        >
                                                            {generatingPnr === booking.pnr ? 'Generating PDF...' : <><Download className="w-4 h-4" /> Download E-Ticket</>}
                                                        </button>
                                                    ) : (
                                                        <div className="bg-[#03281E] border border-[#D4AF37]/25 px-5 py-2.5 rounded-xl flex flex-col items-center justify-center text-center">
                                                            <span className="text-xs font-bold text-[#F3E5AB] mb-0.5">E-Ticket Scheduled</span>
                                                            <span className="text-[10px] text-[#C7D6CF]/70">Unlocks 96h prior to departure</span>
                                                        </div>
                                                    )}
                                                </div>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        )
                    ) : (
                        <div className="max-w-4xl">
                            <div className="flex gap-2 mb-0">
                                <button
                                    onClick={() => setActiveTab('flights')}
                                    className={`px-8 py-4 rounded-t-3xl font-bold text-xs uppercase tracking-widest flex items-center gap-2 transition-all relative top-[1px]
                                        ${activeTab === 'flights'
                                            ? 'bg-[#021A14] text-[#D4AF37] border-x border-t border-[#D4AF37]/35 z-10'
                                            : 'bg-[#03281E]/60 text-[#C7D6CF]/70 hover:text-[#FBF8F1] border-transparent z-0'
                                        }`}
                                >
                                    Flights <span className="text-base">✈️</span>
                                </button>
                                <button
                                    onClick={() => setActiveTab('hotels')}
                                    className={`px-8 py-4 rounded-t-3xl font-bold text-xs uppercase tracking-widest flex items-center gap-2 transition-all relative top-[1px]
                                        ${activeTab === 'hotels'
                                            ? 'bg-[#021A14] text-[#D4AF37] border-x border-t border-[#D4AF37]/35 z-10'
                                            : 'bg-[#03281E]/60 text-[#C7D6CF]/70 hover:text-[#FBF8F1] border-transparent z-0'
                                        }`}
                                >
                                    Stays <span className="text-base">🏨</span>
                                </button>
                            </div>

                            <div className="bg-[#021A14] border border-[#D4AF37]/35 rounded-b-[32px] rounded-tr-[32px] p-8 sm:p-10 md:p-12 shadow-2xl relative z-0">
                                <h2 className="font-serif text-2xl md:text-3xl font-bold text-[#FBF8F1] mb-8">Retrieve Your Booking</h2>

                                <form onSubmit={handleSearch} className="space-y-8 max-w-3xl">
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                                        <div className="space-y-2 text-left">
                                            <label htmlFor="lastName" className="block text-xs font-bold text-[#D4AF37] uppercase tracking-wider ml-1">Surname / Family Name</label>
                                            <input
                                                type="text"
                                                id="lastName"
                                                value={lastName}
                                                onChange={(e) => setLastName(e.target.value)}
                                                placeholder="As printed on passport"
                                                className="w-full px-5 py-4 rounded-2xl border border-[#D4AF37]/25 focus:outline-none focus:border-[#D4AF37] transition-all bg-[#03281E] text-[#FBF8F1] placeholder:text-[#C7D6CF]/40 font-bold"
                                                required
                                            />
                                        </div>
                                        <div className="space-y-2 text-left">
                                            <label htmlFor="confirmationCode" className="block text-xs font-bold text-[#D4AF37] uppercase tracking-wider ml-1">PNR / Reference Code</label>
                                            <input
                                                type="text"
                                                id="confirmationCode"
                                                value={confirmationCode}
                                                onChange={(e) => setConfirmationCode(e.target.value)}
                                                placeholder="e.g. A3BC9X"
                                                className="w-full px-5 py-4 rounded-2xl border border-[#D4AF37]/25 focus:outline-none focus:border-[#D4AF37] transition-all bg-[#03281E] text-[#FBF8F1] placeholder:text-[#C7D6CF]/40 font-bold uppercase font-mono"
                                                required
                                            />
                                        </div>
                                    </div>

                                    <div className="pt-2">
                                        <button
                                            type="submit"
                                            className="w-full sm:w-auto px-10 py-4 bg-[#D4AF37] hover:bg-[#c49b2a] text-[#021A14] font-black text-xs uppercase tracking-[0.2em] rounded-2xl transition-all shadow-xl flex justify-center items-center gap-3"
                                        >
                                            <Search className="w-4 h-4" />
                                            Locate Reservation
                                        </button>
                                    </div>
                                </form>

                                <div className="mt-12 pt-8 border-t border-[#D4AF37]/15 flex flex-col sm:flex-row items-center justify-between gap-6">
                                    <div className="text-center sm:text-left">
                                        <h3 className="font-serif text-xl font-bold text-[#FBF8F1]">Member Sign In</h3>
                                        <p className="text-sm text-[#C7D6CF]/75 mt-1">Sign in to view all confirmed bookings in one ledger.</p>
                                    </div>
                                    <Link to="/auth" className="w-full sm:w-auto px-8 py-3.5 bg-[#03281E] border border-[#D4AF37]/35 text-[#F3E5AB] font-black text-xs uppercase tracking-widest rounded-xl hover:bg-[#D4AF37] hover:text-[#021A14] transition-all flex items-center justify-center gap-2">
                                        Sign In <ArrowRight className="w-4 h-4" />
                                    </Link>
                                </div>

                                {searchedBookings.length > 0 && !user && (
                                    <div className="mt-10 pt-8 border-t border-[#D4AF37]/20 animate-in fade-in slide-in-from-top-4 duration-500">
                                        <h3 className="font-serif text-2xl font-bold text-[#FBF8F1] mb-6 flex items-center gap-3">
                                            <span className="w-1.5 h-7 bg-[#D4AF37] rounded-full" />
                                            Reservation Located
                                        </h3>
                                        {searchedBookings.map(booking => {
                                            const f = booking.flight;
                                            if (!f) return null;
                                            return (
                                                <div key={booking.pnr} className="bg-[#03281E] border border-[#D4AF37]/30 rounded-3xl p-6 mb-6 shadow-xl">
                                                    <div className="flex items-center justify-between mb-6">
                                                        <div className="flex items-center gap-4">
                                                            <div className="w-12 h-12 bg-white rounded-xl flex items-center justify-center p-1.5">
                                                                <img src={`https://images.kiwi.com/airlines/64/${f.airlineCode}.png`} alt={f.airlineCode} className="w-full h-full object-contain"
                                                                    onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }} />
                                                            </div>
                                                            <div>
                                                                <div className="text-sm font-black text-[#FBF8F1] uppercase tracking-tight">{f.flightNumbers}</div>
                                                                <div className="text-[11px] font-bold text-emerald-400 uppercase">Confirmed</div>
                                                            </div>
                                                        </div>
                                                        <div className="text-right">
                                                            <div className="font-serif text-2xl font-bold text-[#F3E5AB]">{f.price} {f.currency}</div>
                                                            <div className="text-[10px] font-bold text-[#C7D6CF]/70 uppercase tracking-widest">Total Paid</div>
                                                        </div>
                                                    </div>

                                                    <div className="bg-[#021A14] rounded-2xl p-5 border border-[#D4AF37]/15 flex items-center justify-between mb-6">
                                                        <div className="flex flex-col">
                                                            <span className="font-serif text-2xl font-bold text-[#FBF8F1] leading-tight">{f.origin}</span>
                                                            <span className="text-xs font-bold text-[#D4AF37] uppercase tracking-widest">{f.departureTime}</span>
                                                        </div>
                                                        <div className="flex flex-col items-center flex-1 px-8">
                                                            <div className="w-full border-t border-dashed border-[#D4AF37]/30 relative">
                                                                <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-[#021A14] px-2 text-sm text-[#D4AF37]">✈</div>
                                                            </div>
                                                        </div>
                                                        <div className="flex flex-col text-right">
                                                            <span className="font-serif text-2xl font-bold text-[#FBF8F1] leading-tight">{f.destination}</span>
                                                            <span className="text-xs font-bold text-[#D4AF37] uppercase tracking-widest">{f.arrivalTime}</span>
                                                        </div>
                                                    </div>

                                                    <div className="flex items-center justify-between">
                                                        <div className="text-xs font-bold text-[#C7D6CF]">
                                                            PNR: <span className="font-mono text-[#D4AF37]">{booking.pnr}</span>
                                                        </div>
                                                        {booking.pnr === 'QUEUED' ? (
                                                            <div className="bg-[#021A14] border border-[#D4AF37]/35 px-4 py-2 rounded-xl flex items-center gap-2">
                                                                <div className="text-[11px] font-bold text-[#F3E5AB]">Ticket Processing · Ready {formatIssuanceDate((booking as any).scheduledIssuanceAt)}</div>
                                                            </div>
                                                        ) : getHoursUntilDeparture(f.departureDate) <= 96 ? (
                                                            <button
                                                                onClick={() => handleDownloadTicket(booking)}
                                                                className="flex items-center gap-2 px-6 py-2.5 bg-[#D4AF37] text-[#021A14] text-xs font-black uppercase tracking-widest rounded-xl hover:bg-[#c49b2a] transition-all shadow-md"
                                                            >
                                                                <Download className="w-3.5 h-3.5" /> E-Ticket
                                                            </button>
                                                        ) : (
                                                            <div className="bg-[#021A14] border border-[#D4AF37]/20 px-4 py-2 rounded-xl text-center">
                                                                <span className="text-[10px] font-bold text-[#F3E5AB] block">E-Ticket Pending (96h prior)</span>
                                                            </div>
                                                        )}
                                                    </div>
                                                </div>
                                            );
                                        })}
                                    </div>
                                )}
                            </div>
                        </div>
                    )}
                </div>
            </main>

            {(user ? bookings : searchedBookings).filter(b => b.flight).map(booking => (
                <div key={`ticket-${booking.pnr}`} style={{ position: 'absolute', top: '-10000px', left: '-10000px' }}>
                    <ETicket
                        ref={(el: HTMLDivElement | null) => { ticketRefs.current[booking.pnr] = el; }}
                        pnr={booking.pnr}
                        bookingDate={booking.bookingDate}
                        orderId={booking.orderId || 'N/A'}
                        paymentMethod={booking.paymentMethod}
                        totalPrice={booking.totalPrice}
                        flight={booking.flight}
                        returnFlight={booking.returnFlight}
                        passengers={Array.isArray(booking.passenger) ? booking.passenger : [booking.passenger].filter(Boolean)}
                        contact={booking.contact || {}}
                        cancellationPlan={booking.cancellationPlan || 'free'}
                        ticketNumbers={ticketNumbersMap[booking.pnr]}
                    />
                </div>
            ))}
        </div>
    );
}
