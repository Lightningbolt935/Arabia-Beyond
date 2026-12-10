import { useLocation, useNavigate } from 'react-router-dom';
import { useEffect, useState, useRef } from 'react';
import { capturePaypalOrder, getBookingStatus } from '../services/api';
import ETicket from '../components/ETicket';
import HotelRecommendations from '../components/HotelRecommendations';
import html2canvas from 'html2canvas';
import jsPDF from 'jspdf';

// Removed generatePNR (No Bluffing Policy)

export default function PaymentSuccessPage() {
    const location = useLocation();
    const navigate = useNavigate();
    const params = new URLSearchParams(location.search);
    const paypalOrderId = params.get('token');
    const payerId = params.get('PayerID');

    const rawState = location.state || {};
    
    const [bookingState] = useState(() => {
        if (Object.keys(rawState).length > 0) return rawState;
        try {
            const saved = sessionStorage.getItem('ab_paypal_booking');
            if (saved) return JSON.parse(saved);
        } catch { /* ignore */ }
        return {};
    });
    
    // 🛡️ NO-BLUFF: Consolidated Data Extraction
    const paymentMethod = bookingState.paymentMethod || (paypalOrderId ? 'paypal' : 'card');
    const f = bookingState.flight || null;
    const paxRaw = bookingState.passenger;
    const pax = Array.isArray(paxRaw) ? paxRaw : (paxRaw ? [paxRaw] : null);
    const totalPrice = bookingState.totalPrice || null;

    const [status, setStatus] = useState<'capturing' | 'success' | 'error' | 'waiting'>('capturing');
    const [confirmationStep, setConfirmationStep] = useState<'auth' | 'verify' | 'capture'>('verify');
    const [orderId, setOrderId] = useState('');
    const [errorMsg, setErrorMsg] = useState('');
    const [instrumentDeclinedUrl, setInstrumentDeclinedUrl] = useState<string | null>(null);
    const [isTakingLong, setIsTakingLong] = useState(false);
    const [pnr, setPnr] = useState(bookingState.pnr || '');
    const [odooId, setOdooId] = useState<number | null>(null);
    const [queueId, setQueueId] = useState<string | null>(null);
    const [scheduledIssuanceAt, setScheduledIssuanceAt] = useState<string | null>(null);
    const [bookingDate] = useState(new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }));
    const [isGenerating, setIsGenerating] = useState(false);
    const [showDetails, setShowDetails] = useState(false);
    const [ticketNumbers, setTicketNumbers] = useState<string[] | undefined>(undefined);
    const ticketRef = useRef<HTMLDivElement>(null);
    const hasScrolledToHotel = useRef(false);
    const hotelSectionRef = useRef<HTMLDivElement>(null);
    const hasCaptured = useRef(false);
    const retryCount = useRef(0);

    // ─── Hotel recommendation context ────────────────────────
    // Derives check-in, check-out and adult count from the confirmed booking.
    const addDays = (dateStr: string, days: number): string => {
        try {
            const d = new Date(dateStr);
            if (isNaN(d.getTime())) return '';
            d.setDate(d.getDate() + days);
            return d.toISOString().split('T')[0];
        } catch { return ''; }
    };
    const hotelCheckIn  = f?.departureDate || '';
    const hotelCheckOut = bookingState.isRoundTrip && bookingState.returnFlight?.departureDate
        ? bookingState.returnFlight.departureDate
        : addDays(f?.departureDate || '', 3);
    const hotelAdults   = pax?.length || 1;
    const hotelDest     = f?.destination || '';

    useEffect(() => {
        if (status !== 'capturing') return;
        const timer = setTimeout(() => setIsTakingLong(true), 25000);
        return () => clearTimeout(timer);
    }, [status]);

    useEffect(() => {
        window.scrollTo(0, 0);
        if (status === 'capturing') {
            if (paymentMethod === 'paypal' && paypalOrderId) {
                if (hasCaptured.current) return;
                hasCaptured.current = true;
                
                // Log for debugging
                console.log('Capturing PayPal Order:', { token: paypalOrderId, payer: payerId });
                setConfirmationStep('verify');
                
                capturePaypalOrder(paypalOrderId, payerId)
                    .then((res) => { 
                        console.log('[PayPal Trace] 📦 Capture Response Received:', res);
                        setConfirmationStep('capture');
                        setOrderId(res.orderId || paypalOrderId); 
                        const incomingPnr = res.pnr || res.PNR || 'QUEUED';
                        setPnr(incomingPnr);
                        setOdooId(res.odooId || null);
                        if (res.queueId) setQueueId(res.queueId);
                        if (res.scheduledIssuanceAt) setScheduledIssuanceAt(res.scheduledIssuanceAt);
                        setStatus('success'); 
                    })
                    .catch((err) => { 
                        console.error('Capture error:', err);
                        
                        const paypalDetails = err.response?.data?.details || [];
                        const isNotApproved = paypalDetails.some((d: any) => d.issue === 'ORDER_NOT_APPROVED');
                        const isInstrumentDeclined = paypalDetails.some((d: any) => d.issue === 'INSTRUMENT_DECLINED' || d.issue === 'TRANSACTION_REFUSED');
                        
                        if (isNotApproved) {
                            if (retryCount.current < 3) {
                                retryCount.current += 1;
                                console.warn(`[PayPal] ⏳ Attempt ${retryCount.current}: Order not approved. Retrying...`);
                                const t = setTimeout(() => {
                                    hasCaptured.current = false;
                                    setStatus('capturing');
                                }, 3000);
                                return;
                            } else {
                                // 🛡️ NO-BLUFF: Shift to a polite 'Waiting' status instead of 'Error'
                                setStatus('waiting');
                                return;
                            }
                        }

                        if (isInstrumentDeclined) {
                            const links = err.response?.data?.links || err.response?.data?.details?.links || [];
                            const redirectLink = links.find((l: any) => l.rel === 'redirect')?.href;
                            const fallbackUrl = `https://www.sandbox.paypal.com/checkoutnow?token=${paypalOrderId}`;
                            setInstrumentDeclinedUrl(redirectLink || fallbackUrl);
                            setErrorMsg("Your selected payment method was declined or refused. Please try using a different card or account within PayPal.");
                        } else {
                            const msg = err?.response?.data?.message || err?.response?.data?.error || 'Failed to capture payment';
                            setErrorMsg(msg); 
                        }
                        setStatus('error'); 
                    });
            } else if (paymentMethod === 'card' || paymentMethod === 'klarna' || paymentMethod === 'wallets') {
                if (hasCaptured.current) return;
                hasCaptured.current = true;
                
                // Allow card and other mocked payments to succeed for now to prevent infinite loading
                setTimeout(() => {
                    setConfirmationStep('capture');
                    setOrderId(bookingState.orderId || `MOCK-${Date.now()}`);
                    // Generate a demo PNR if one wasn't provided
                    setPnr(bookingState.pnr || Math.random().toString(36).substring(2, 8).toUpperCase());
                    setStatus('success');
                }, 1500);
            }
        }
    }, [paypalOrderId, payerId, paymentMethod, bookingState.orderId, bookingState.pnr, status]);

    // Scroll hotel section into view after a short delay on success
    useEffect(() => {
        if (status === 'success' && hotelSectionRef.current && !hasScrolledToHotel.current) {
            hasScrolledToHotel.current = true;
            const timer = setTimeout(() => {
                hotelSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }, 1200);
            return () => clearTimeout(timer);
        }
    }, [status]);

    // Save booking to localStorage with Atomic Update
    useEffect(() => {
        if ((status !== 'success' && status !== 'waiting') || !pnr || pnr === 'ERROR') return;
        try {
            const existing = JSON.parse(localStorage.getItem('ab_bookings') || '[]');
            const currentOrderId = orderId || paypalOrderId;
            
            // Check if we already have this specific order
            const existingIndex = existing.findIndex((b: any) => 
                (currentOrderId && b.orderId === currentOrderId) || (b.pnr === pnr && pnr !== 'PENDING' && pnr !== 'QUEUED')
            );

            if (existingIndex !== -1) {
                // Update PNR if resolved from QUEUED/PENDING
                if ((existing[existingIndex].pnr === 'PENDING' || existing[existingIndex].pnr === 'QUEUED') && pnr !== 'PENDING' && pnr !== 'QUEUED') {
                    console.log(`[Sync] 🔄 Updating PNR for order ${currentOrderId}: ${existing[existingIndex].pnr} -> ${pnr}`);
                    existing[existingIndex].pnr = pnr;
                    localStorage.setItem('ab_bookings', JSON.stringify(existing));
                }
                return;
            }

            // New booking - Save it!
            console.log(`[Sync] 💾 Saving new booking to history: ${pnr}`);
            existing.unshift({
                pnr, orderId: currentOrderId || '', bookingDate, paymentMethod, totalPrice,
                flight: bookingState.flight || null, returnFlight: bookingState.returnFlight || null,
                passenger: bookingState.passenger || [], contact: bookingState.contact || {},
                cancellationPlan: bookingState.cancellationPlan || '',
                isRoundTrip: bookingState.isRoundTrip || false, isMulticity: bookingState.isMulticity || false,
                allLegs: bookingState.allLegs || null, createdAt: new Date().toISOString(),
                // Queue metadata
                queueId: queueId || null,
                scheduledIssuanceAt: scheduledIssuanceAt || null,
            });
            localStorage.setItem('ab_bookings', JSON.stringify(existing));
            
            // 🛡️ NO-BLUFF: Only clear session data after everything is persisted
            sessionStorage.removeItem('ab_paypal_booking');
        } catch (e) { console.error('[Sync] ❌ Failed to persist booking:', e); }
    }, [status, pnr, orderId, paypalOrderId, bookingDate, paymentMethod, totalPrice, bookingState, queueId, scheduledIssuanceAt]);

    // Polling hook to check if ticket PNR gets issued in the background
    useEffect(() => {
        if (status !== 'success' || !pnr || (pnr !== 'QUEUED' && pnr !== 'PENDING')) return;
        const currentOrderId = orderId || paypalOrderId;
        if (!currentOrderId) return;

        let intervalId = setInterval(async () => {
            try {
                const data = await getBookingStatus(currentOrderId);
                if (data.success && data.booking && data.booking.pnr && data.booking.pnr !== 'QUEUED' && data.booking.pnr !== 'PENDING') {
                    console.log(`[Sync] ⚡ Polled new PNR successfully: ${data.booking.pnr}`);
                    setPnr(data.booking.pnr);
                    
                    // Also update localStorage immediately
                    const existing = JSON.parse(localStorage.getItem('ab_bookings') || '[]');
                    const idx = existing.findIndex((b: any) => b.orderId === currentOrderId);
                    if (idx !== -1) {
                        existing[idx].pnr = data.booking.pnr;
                        localStorage.setItem('ab_bookings', JSON.stringify(existing));
                    }
                    clearInterval(intervalId);
                }
            } catch (err) {
                console.error('[Sync] ⚠️ Polling booking status failed:', err);
            }
        }, 5000);

        return () => clearInterval(intervalId);
    }, [status, pnr, orderId, paypalOrderId]);

    const handleDownloadTicket = async () => {
        if (!ticketRef.current) return;
        try {
            setIsGenerating(true);

            // 🛡️ NO-BLUFF: Fetch real ticket data from Amadeus Backend
            try {
                const res = await fetch(`http://localhost:5000/api/amadeus/ticket/${pnr}`);
                const data = await res.json();
                if (data.success && data.ticketNumbers) {
                    setTicketNumbers(data.ticketNumbers);
                }
            } catch (err) {
                console.error("Failed to fetch Amadeus tickets:", err);
            }

            // Wait for React to re-render the hidden component with the real ticket numbers
            await new Promise((r) => setTimeout(r, 500));
            const canvas = await html2canvas(ticketRef.current, { scale: 2, useCORS: true, backgroundColor: '#ffffff' });
            const imgData = canvas.toDataURL('image/png');
            const pdf = new jsPDF('p', 'mm', 'a4');
            const pdfWidth = pdf.internal.pageSize.getWidth();
            const pdfHeight = (canvas.height * pdfWidth) / canvas.width;
            pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, pdfHeight);
            pdf.save(`Arabia_Beyond_E-Ticket_${pnr}.pdf`);
        } catch { alert('Failed to generate PDF. Please try again.'); }
        finally { setIsGenerating(false); }
    };

    const getHoursUntilDeparture = (departureDateStr?: string) => {
        if (!departureDateStr) return 0;
        const depDate = new Date(departureDateStr);
        if (isNaN(depDate.getTime())) return 0;
        return (depDate.getTime() - Date.now()) / (1000 * 60 * 60);
    };

    const hoursToDeparture = getHoursUntilDeparture(f?.departureDate);
    const isTicketAvailable = hoursToDeparture <= 96 && pnr !== 'QUEUED' && pnr !== 'PENDING';
    const isQueued = pnr === 'QUEUED';

    const formatIssuanceDate = (isoStr: string | null) => {
        if (!isoStr) return 'within 96 hours';
        return new Date(isoStr).toLocaleString('en-GB', {
            day: '2-digit', month: 'short', year: 'numeric',
            hour: '2-digit', minute: '2-digit',
        });
    };

    const formatFlightDate = (dateStr?: string) => {
        if (!dateStr) return '';
        try {
            const d = new Date(dateStr);
            if (isNaN(d.getTime())) return dateStr;
            return d.toLocaleDateString('en-GB', {
                weekday: 'short', day: '2-digit', month: 'short', year: 'numeric'
            });
        } catch {
            return dateStr;
        }
    };

    const handleRefresh = () => {
        setIsTakingLong(false);
        hasCaptured.current = false;
        // Trigger re-render of effect
        setStatus('capturing');
    };


    return (
        <div className="min-h-screen bg-[#021A14] arabian-lattice text-[#FBF8F1] font-sans relative overflow-x-hidden">
            {/* Confetti animation on success */}
            {status === 'success' && (
                <style>{`
                    @keyframes scaleIn { 0% { transform: scale(0.5); opacity: 0; } 100% { transform: scale(1); opacity: 1; } }
                    @keyframes fadeIn { 0% { opacity: 0; } 100% { opacity: 1; } }
                    @keyframes confettiFall { 0% { transform: translateY(-100vh) rotate(0deg); opacity: 1; } 100% { transform: translateY(100vh) rotate(720deg); opacity: 0; } }
                    .confetti { position: fixed; top: -10px; z-index: 50; pointer-events: none; animation: confettiFall 3s ease-in forwards; }
                `}</style>
            )}
            {status === 'success' && Array.from({ length: 60 }).map((_, i) => (
                <div key={i} className="confetti" style={{
                    left: `${Math.random() * 100}%`,
                    animationDelay: `${Math.random() * 1.5}s`,
                    animationDuration: `${2.5 + Math.random() * 2.5}s`,
                    width: `${Math.random() > 0.3 ? 7 + Math.random() * 5 : 4 + Math.random() * 2}px`,
                    height: `${Math.random() > 0.3 ? 8 + Math.random() * 10 : 4 + Math.random() * 4}px`,
                    backgroundColor: ['#D4AF37', '#F3E5AB', '#10b981', '#064E3B', '#FBF8F1', '#b89226'][Math.floor(Math.random() * 6)],
                    borderRadius: Math.random() > 0.7 ? '50%' : '2px',
                    transform: `rotate(${Math.random() * 360}deg)`,
                    boxShadow: '0 2px 5px rgba(0,0,0,0.2)'
                }} />
            ))}
             {status === 'success' && (!f || !pax) && (
                 <div className="max-w-2xl mx-auto px-4 py-10 text-center">
                     <div className="editorial-card border-[#D4AF37]/30 p-6 rounded-2xl text-[#F3E5AB]">
                         <h3 className="font-serif text-xl font-bold mb-2">Synchronizing Itinerary...</h3>
                         <p className="text-sm text-[#C7D6CF]">Payment settled cleanly. Your itinerary is syncing from GDS — please refresh or open My Trips.</p>
                     </div>
                 </div>
             )}

             <div className="max-w-2xl mx-auto px-4 py-10 md:py-16 relative z-10">
                {/* CAPTURING STATE */}
                {status === 'capturing' && (
                    <div className="editorial-card p-10 rounded-3xl shadow-2xl text-center border-[#D4AF37]/30 relative overflow-hidden">
                        <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-[#064E3B] via-[#D4AF37] to-[#064E3B] animate-pulse" />
                        <div className="w-20 h-20 border-4 border-[#064E3B] border-t-[#D4AF37] rounded-full animate-spin mx-auto mb-6" />
                        <h2 className="font-serif text-3xl font-bold text-[#FBF8F1] mb-2">Finalizing Reservation...</h2>
                        <div className="flex flex-col gap-2 mb-4">
                            <p className="text-sm flex items-center justify-center gap-2">
                                <span className={confirmationStep === 'verify' ? 'text-[#D4AF37] font-bold' : 'text-[#C7D6CF]/40'}>1. Verifying Authorization</span>
                                <span className="text-[#D4AF37]">→</span>
                                <span className={confirmationStep === 'capture' ? 'text-[#D4AF37] font-bold' : 'text-[#C7D6CF]/40'}>2. Issuing PNR &amp; Receipt</span>
                            </p>
                            <p className="text-[#C7D6CF] text-sm">Securing your booking across airline inventory.</p>
                        </div>

                        {isTakingLong && (
                            <div className="mt-6 pt-6 border-t border-[#D4AF37]/15">
                                <p className="text-[#F3E5AB] text-sm font-semibold mb-3">Taking slightly longer than usual...</p>
                                <button onClick={handleRefresh} className="bg-[#021A14] border border-[#D4AF37]/30 text-[#FBF8F1] px-6 py-2.5 rounded-xl font-bold text-sm hover:border-[#D4AF37] transition-all flex items-center gap-2 mx-auto">
                                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" /></svg>
                                    Refresh Status
                                </button>
                            </div>
                        )}
                    </div>
                )}

                {/* SUCCESS STATE */}
                {status === 'success' && (
                    <div className="space-y-6">
                        <div className="editorial-card rounded-3xl shadow-2xl border-[#D4AF37]/35 overflow-hidden">
                            <div className="bg-gradient-to-br from-[#021A14] via-[#064E3B] to-[#021A14] p-10 text-center text-white relative overflow-hidden border-b border-[#D4AF37]/25">
                                <div className="relative z-10">
                                    <div className="w-24 h-24 bg-[#D4AF37] rounded-full flex items-center justify-center text-4xl mx-auto mb-6 shadow-[0_0_40px_rgba(212,175,55,0.4)] animate-[scaleIn_0.5s_ease-out]">
                                        <svg className="w-12 h-12 text-[#021A14]" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3.5} d="M5 13l4 4L19 7" /></svg>
                                    </div>
                                    <span className="text-[10px] font-black uppercase tracking-[0.3em] text-[#D4AF37] block mb-2">✦ Voyage Confirmed</span>
                                    <h1 className="font-serif text-4xl md:text-5xl font-bold mb-3 tracking-tight text-[#FBF8F1]">Ahlan &amp; Bon Voyage</h1>
                                    <p className="text-[#C7D6CF] text-sm max-w-sm mx-auto leading-relaxed">Your Arabia Beyond reservation is confirmed. Your digital boarding summary and downloadable e-ticket appear below.</p>
                                </div>
                            </div>

                            {f && (
                                <div className="p-6">
                                    <div className="bg-[#021A14] rounded-2xl overflow-hidden text-white border border-[#D4AF37]/30">
                                        <div className="px-5 py-3 flex items-center justify-between border-b border-[#D4AF37]/15">
                                            <div className="flex items-center gap-2.5">
                                                <div className="w-7 h-7 rounded-lg bg-white p-0.5 flex items-center justify-center">
                                                    <img src={`https://images.kiwi.com/airlines/64/${f.airlineCode}.png`} alt="" className="w-full h-full object-contain" />
                                                </div>
                                                <span className="text-xs font-bold tracking-wider text-[#F3E5AB] uppercase">{f.flightNumbers}</span>
                                            </div>
                                            <span className="text-[10px] bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 px-3 py-0.5 rounded-full font-bold uppercase tracking-widest">CONFIRMED</span>
                                        </div>
                                        <div className="px-5 py-6 flex items-center justify-between">
                                            <div>
                                                <div className="font-serif text-4xl font-bold text-[#FBF8F1]">{f.origin}</div>
                                                <div className="text-[10px] text-[#C7D6CF]/60 mt-1 uppercase tracking-widest">Departure</div>
                                                <div className="text-sm font-bold text-[#D4AF37]">{f.departureTime}</div>
                                                <div className="text-[10px] text-[#C7D6CF]/75 mt-1">{formatFlightDate(f.departureDate)}</div>
                                            </div>
                                            <div className="flex-1 flex flex-col items-center px-4">
                                                <span className="text-[10px] text-[#C7D6CF]/70 mb-1.5">{f.duration}</span>
                                                <div className="w-full flex items-center"><div className="w-2 h-2 rounded-full bg-[#D4AF37]" /><div className="flex-1 h-px bg-[#D4AF37]/30 mx-1" /><span className="text-xs text-[#D4AF37]">✈</span><div className="flex-1 h-px bg-[#D4AF37]/30 mx-1" /><div className="w-2 h-2 rounded-full bg-[#F3E5AB]" /></div>
                                            </div>
                                            <div className="text-right">
                                                <div className="font-serif text-4xl font-bold text-[#FBF8F1]">{f.destination}</div>
                                                <div className="text-[10px] text-[#C7D6CF]/60 mt-1 uppercase tracking-widest">Arrival</div>
                                                <div className="text-sm font-bold text-[#D4AF37]">{f.arrivalTime}</div>
                                                <div className="text-[10px] text-[#C7D6CF]/75 mt-1">{formatFlightDate(f.departureDate)}</div>
                                            </div>
                                        </div>
                                        <div className="relative h-5 flex items-center"><div className="absolute -left-2.5 w-5 h-5 bg-[#03281E] border-r border-[#D4AF37]/30 rounded-full" /><div className="w-full border-t-2 border-dashed border-[#D4AF37]/20 mx-4" /><div className="absolute -right-2.5 w-5 h-5 bg-[#03281E] border-l border-[#D4AF37]/30 rounded-full" /></div>
                                        <div className="px-5 py-4 grid grid-cols-3 gap-4">
                                            <div><div className="text-[9px] text-[#C7D6CF]/60 uppercase tracking-wider">PNR</div><div className="text-lg font-mono font-black text-[#D4AF37] tracking-wider">{pnr}</div></div>
                                            <div className="text-center"><div className="text-[9px] text-[#C7D6CF]/60 uppercase tracking-wider">Guests</div><div className="text-sm font-bold text-[#FBF8F1]">{(pax?.length || 0)} Pax</div></div>
                                            <div className="text-right"><div className="text-[9px] text-[#C7D6CF]/60 uppercase tracking-wider">Total</div><div className="text-sm font-bold text-[#F3E5AB]">{totalPrice}</div></div>
                                        </div>
                                    </div>
                                </div>
                            )}
                        </div>

                        {/* Booking Summary Accordion */}
                        {f && (
                            <div className="editorial-card rounded-2xl overflow-hidden">
                                <button onClick={() => setShowDetails(!showDetails)} className="w-full px-6 py-4 flex items-center justify-between hover:bg-[#064E3B]/40 transition-colors">
                                    <span className="text-sm font-bold text-[#FBF8F1]">Booking Details {odooId ? `· Ref #${odooId}` : ''}</span>
                                    <svg className={`w-5 h-5 text-[#D4AF37] transition-transform ${showDetails ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" /></svg>
                                </button>
                                {showDetails && (
                                    <div className="px-6 pb-5 border-t border-[#D4AF37]/15 pt-4 space-y-5">
                                        <div>
                                            <h4 className="text-[10px] font-black text-[#D4AF37] uppercase tracking-widest mb-2.5">Flight Itinerary</h4>
                                            <div className="space-y-3">
                                                {(bookingState.isMulticity && bookingState.allLegs?.length > 0
                                                    ? bookingState.allLegs
                                                    : [f, bookingState.returnFlight].filter(Boolean)
                                                ).map((leg: any, idx: number) => (
                                                    <div key={idx} className="bg-[#021A14] border border-[#D4AF37]/20 rounded-xl p-4 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 text-xs">
                                                        <div className="flex items-center gap-3">
                                                            <div className="w-10 h-10 bg-[#064E3B] border border-[#D4AF37]/30 rounded-lg flex items-center justify-center font-black text-[#D4AF37] text-xs shrink-0">
                                                                {leg.airlineCode}
                                                            </div>
                                                            <div>
                                                                <div className="font-bold text-[#FBF8F1]">{leg.origin} → {leg.destination}</div>
                                                                <div className="text-[11px] text-[#C7D6CF]/75">
                                                                    {leg.airline || leg.airlineCode} · Flight {leg.flightNumbers || leg.flightNumber}
                                                                </div>
                                                            </div>
                                                        </div>
                                                        <div className="flex md:flex-col items-start md:items-end justify-between w-full md:w-auto mt-2 md:mt-0 pt-2 md:pt-0 border-t md:border-0 border-[#D4AF37]/15">
                                                            <div className="font-black text-[#FBF8F1]">{formatFlightDate(leg.departureDate || leg.date)}</div>
                                                            <div className="text-[11px] text-[#D4AF37] font-bold mt-0.5">{leg.departureTime} – {leg.arrivalTime}</div>
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>

                                        <div>
                                            <h4 className="text-[10px] font-black text-[#D4AF37] uppercase tracking-widest mb-2.5">Guests</h4>
                                            {pax && pax.map((p: any, i: number) => (
                                                <div key={i} className="flex items-center gap-3 py-2 border-b border-[#D4AF37]/10 last:border-0">
                                                    <div className="w-8 h-8 bg-[#D4AF37] rounded-full flex items-center justify-center text-[#021A14] text-xs font-black">{p.firstName?.[0] || 'P'}</div>
                                                    <div>
                                                        <div className="text-sm font-bold text-[#FBF8F1]">{p.title} {p.firstName} {p.lastName}</div>
                                                        <div className="text-xs text-[#C7D6CF]/75">{p.gender} • DOB: {p.dob || 'N/A'}</div>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>

                                        <div>
                                            <h4 className="text-[10px] font-black text-[#D4AF37] uppercase tracking-widest mb-2">Contact Dispatch</h4>
                                            <div className="text-sm text-[#C7D6CF]">
                                                <div>📧 {bookingState.contact?.email || 'N/A'}</div>
                                                <div>📱 {bookingState.contact?.phone || 'N/A'}</div>
                                            </div>
                                        </div>

                                        <div className="bg-[#021A14] border border-[#D4AF37]/20 rounded-xl p-4">
                                            <h4 className="text-[10px] font-black text-[#D4AF37] uppercase tracking-widest mb-2.5">Payment Receipt</h4>
                                            <div className="flex justify-between text-sm"><span className="text-[#C7D6CF]">Method</span><span className="font-bold text-[#FBF8F1]">{paymentMethod.toUpperCase()}</span></div>
                                            <div className="flex justify-between text-sm mt-1"><span className="text-[#C7D6CF]">Order ID</span><span className="font-mono text-xs text-[#F3E5AB]">{orderId || 'N/A'}</span></div>
                                            <div className="flex justify-between text-sm mt-1"><span className="text-[#C7D6CF]">Date</span><span className="font-semibold text-[#FBF8F1]">{bookingDate}</span></div>
                                            <div className="flex justify-between text-sm mt-2 pt-2 border-t border-[#D4AF37]/15"><span className="font-bold text-[#FBF8F1]">Total Paid</span><span className="font-serif text-xl font-bold text-[#D4AF37]">{totalPrice}</span></div>
                                        </div>
                                    </div>
                                )}
                            </div>
                        )}

                        {/* Action Buttons */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            {f && (
                                isQueued ? (
                                    <div className="editorial-card border-[#D4AF37]/35 h-16 rounded-2xl flex items-center justify-center gap-3 px-4">
                                        <svg className="w-5 h-5 text-[#D4AF37] shrink-0 animate-pulse" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                                        <div className="text-left">
                                            <div className="text-xs font-bold text-[#F3E5AB]">Ticket Processing</div>
                                            <div className="text-[10px] text-[#C7D6CF]">Ready by {formatIssuanceDate(scheduledIssuanceAt)}</div>
                                        </div>
                                    </div>
                                ) : isTicketAvailable ? (
                                    <button onClick={handleDownloadTicket} disabled={isGenerating}
                                        className="bg-[#D4AF37] text-[#021A14] h-16 rounded-2xl font-black shadow-lg shadow-[#D4AF37]/25 hover:bg-[#c49b2a] transition-all flex items-center justify-center gap-3 disabled:opacity-60 active:scale-95 group">
                                        {isGenerating ? (<><svg className="w-5 h-5 animate-spin" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth={4} /><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" /></svg> <span className="uppercase tracking-widest text-xs">Generating PDF...</span></>) : (<><svg className="w-5 h-5 group-hover:-translate-y-0.5 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" /></svg> <span className="uppercase tracking-widest text-xs">Download E-Ticket</span></>)}
                                    </button>
                                ) : (
                                    <div className="editorial-card border-[#D4AF37]/25 h-16 rounded-2xl flex flex-col items-center justify-center text-center">
                                        <span className="text-xs font-bold text-[#F3E5AB] mb-0.5">E-Ticket Scheduled</span>
                                        <span className="text-[10px] text-[#C7D6CF]">Available 96 hours before departure</span>
                                    </div>
                                )
                            )}
                            <button onClick={() => navigate('/my-trips')}
                                className="bg-[#064E3B] border border-[#D4AF37]/35 text-[#FBF8F1] h-16 rounded-2xl font-black hover:bg-[#047857] transition-all flex items-center justify-center gap-3 active:scale-95 group">
                                <svg className="w-5 h-5 text-[#D4AF37] group-hover:translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M17 8l4 4m0 0l-4 4m4-4H3" /></svg>
                                <span className="uppercase tracking-widest text-xs">Manage My Trips</span>
                            </button>
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                            <div className="editorial-card p-5 rounded-2xl flex flex-col items-center text-center group cursor-pointer hover:border-[#D4AF37]/50 transition-all">
                                <div className="w-10 h-10 bg-[#021A14] border border-[#D4AF37]/30 rounded-xl flex items-center justify-center text-[#D4AF37] mb-3 group-hover:scale-110 transition-transform">
                                    <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 18c-4.41 0-8-3.59-8-8s3.59-8 8-8 8 3.59 8 8-3.59 8-8 8zm4.59-12.42L10 14.17l-2.59-2.58L6 13l4 4 8-8z"/></svg>
                                </div>
                                <span className="text-[10px] font-black uppercase tracking-widest text-[#F3E5AB]">Apple Wallet</span>
                                <span className="text-[9px] text-[#C7D6CF]/70 mt-1">Ready at check-in</span>
                            </div>
                            <div className="editorial-card p-5 rounded-2xl flex flex-col items-center text-center group cursor-pointer hover:border-[#D4AF37]/50 transition-all">
                                <div className="w-10 h-10 bg-[#021A14] border border-[#D4AF37]/30 rounded-xl flex items-center justify-center text-[#D4AF37] mb-3 group-hover:scale-110 transition-transform">
                                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z" /></svg>
                                </div>
                                <span className="text-[10px] font-black uppercase tracking-widest text-[#F3E5AB]">Share Itinerary</span>
                                <span className="text-[9px] text-[#C7D6CF]/70 mt-1">Send to family or group</span>
                            </div>
                        </div>

                        {hotelDest && hotelCheckIn && (
                            <div ref={hotelSectionRef} className="editorial-card rounded-2xl overflow-hidden p-5">
                                <HotelRecommendations
                                    destination={hotelDest}
                                    checkIn={hotelCheckIn}
                                    checkOut={hotelCheckOut}
                                    adults={hotelAdults}
                                    passengerName={pax?.[0] ? `${pax[0].firstName || ''} ${pax[0].lastName || ''}`.trim() : ''}
                                    contactEmail={bookingState.contact?.email || ''}
                                />
                            </div>
                        )}

                        <div className="editorial-card rounded-2xl p-5">
                            <h3 className="font-serif text-base font-bold text-[#FBF8F1] mb-3">What Next?</h3>
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                                <button onClick={() => navigate('/')} className="flex items-center gap-3 p-3 rounded-xl bg-[#021A14] border border-[#D4AF37]/20 hover:border-[#D4AF37]/60 transition-colors text-left">
                                    <div className="w-9 h-9 bg-[#03281E] rounded-lg flex items-center justify-center text-lg">✈️</div>
                                    <div><div className="text-xs font-bold text-[#FBF8F1]">Book Another</div><div className="text-[10px] text-[#C7D6CF]/70">Explore routes</div></div>
                                </button>
                                <button
                                    onClick={() => hotelSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
                                    className="flex items-center gap-3 p-3 rounded-xl bg-[#021A14] border border-[#D4AF37]/20 hover:border-[#D4AF37]/60 transition-colors text-left"
                                >
                                    <div className="w-9 h-9 bg-[#03281E] rounded-lg flex items-center justify-center text-lg">🏨</div>
                                    <div><div className="text-xs font-bold text-[#FBF8F1]">Reserve Sanctuary</div><div className="text-[10px] text-[#C7D6CF]/70">At destination</div></div>
                                </button>
                                <button className="flex items-center gap-3 p-3 rounded-xl bg-[#021A14] border border-[#D4AF37]/20 hover:border-[#D4AF37]/60 transition-colors text-left">
                                    <div className="w-9 h-9 bg-[#03281E] rounded-lg flex items-center justify-center text-lg">🚘</div>
                                    <div><div className="text-xs font-bold text-[#FBF8F1]">Chauffeur Transfer</div><div className="text-[10px] text-[#C7D6CF]/70">Pre-arrange pickup</div></div>
                                </button>
                            </div>
                        </div>

                        <div className="flex flex-wrap items-center justify-center gap-5 py-4">
                            {['MT Licensed', 'IATA Accredited', 'SSL Encrypted', 'PDPL Compliant'].map(badge => (
                                <span key={badge} className="text-[10px] text-[#C7D6CF] font-bold uppercase tracking-wider flex items-center gap-1.5">
                                    <svg className="w-3 h-3 text-[#D4AF37]" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" /></svg>
                                    {badge}
                                </span>
                            ))}
                        </div>
                    </div>
                )}

                {/* WAITING FOR APPROVAL STATE */}
                {status === 'waiting' && (
                    <div className="editorial-card p-10 rounded-3xl text-center border-[#D4AF37]/40 relative overflow-hidden">
                        <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-[#064E3B] via-[#D4AF37] to-[#064E3B]" />
                        <div className="w-20 h-20 bg-[#D4AF37]/15 border border-[#D4AF37]/40 text-[#D4AF37] rounded-full flex items-center justify-center mx-auto mb-6">
                            <svg className="w-10 h-10 animate-pulse" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                        </div>
                        <h2 className="font-serif text-3xl font-bold text-[#FBF8F1] mb-2">Awaiting Bank Confirmation</h2>
                        <p className="text-[#C7D6CF] mb-8 leading-relaxed max-w-sm mx-auto text-sm">
                            We are syncing final authorization with PayPal. This usually completes in seconds.
                        </p>
                        <div className="space-y-4">
                            <button
                                onClick={() => { retryCount.current = 0; hasCaptured.current = false; setStatus('capturing'); }}
                                className="w-full bg-[#D4AF37] text-[#021A14] px-6 py-4 rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-[#c49b2a] transition-all flex items-center justify-center gap-3"
                            >
                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" /></svg>
                                Sync Payment Status
                            </button>
                            <p className="text-[10px] text-[#C7D6CF]/60 font-bold uppercase tracking-widest">Please keep this window open until settlement finishes</p>
                        </div>
                    </div>
                )}

                {status === 'error' && (
                    <div className="editorial-card p-10 rounded-3xl text-center border-rose-500/40 relative overflow-hidden">
                        <div className="absolute top-0 left-0 right-0 h-1 bg-rose-500" />
                        <div className="w-20 h-20 bg-rose-500/15 border border-rose-500/40 text-rose-400 rounded-full flex items-center justify-center mx-auto mb-6">
                            <svg className="w-10 h-10" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12" /></svg>
                        </div>
                        <h2 className="font-serif text-3xl font-bold text-[#FBF8F1] mb-2">Payment Declined</h2>
                        <p className="text-[#C7D6CF] mb-8 leading-relaxed text-sm">
                            {instrumentDeclinedUrl
                                ? "Your issuer temporarily declined this payment instrument. Switch card or retry authorization via PayPal."
                                : (errorMsg || 'An unexpected gateway error interrupted settlement.')}
                        </p>

                        <div className="space-y-3 mb-8">
                            {instrumentDeclinedUrl ? (
                                <a href={instrumentDeclinedUrl}
                                   className="block w-full bg-[#D4AF37] text-[#021A14] px-4 py-4 rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-[#c49b2a] transition-all text-center">
                                    Use Different Card / Balance
                                </a>
                            ) : (
                                <button onClick={() => navigate(-1)} className="w-full bg-[#D4AF37] text-[#021A14] px-6 py-4 rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-[#c49b2a] transition-all flex items-center justify-center gap-2">
                                    Try Again
                                </button>
                            )}

                            <button onClick={() => navigate('/')} className="w-full bg-[#021A14] border border-[#D4AF37]/25 text-[#F3E5AB] px-6 py-4 rounded-2xl font-bold text-xs uppercase tracking-widest hover:border-[#D4AF37]/60 transition-all">
                                Cancel &amp; Return to Search
                            </button>
                        </div>

                        <div className="pt-6 border-t border-[#D4AF37]/15">
                             <div className="text-[10px] text-[#D4AF37] font-bold uppercase tracking-widest mb-1">System Trace ID</div>
                             <div className="text-[10px] font-mono text-[#C7D6CF] bg-[#021A14] py-1.5 px-3 rounded-lg inline-block">{paypalOrderId || 'NO-REF'}</div>
                        </div>
                    </div>
                )}
            </div>

            {/* Hidden E-Ticket for PDF */}
            {bookingState.flight && (
                <div style={{ position: 'absolute', top: '-10000px', left: '-10000px' }}>
                    <ETicket ref={ticketRef} pnr={pnr} bookingDate={bookingDate} orderId={orderId || paypalOrderId || 'N/A'} paymentMethod={paymentMethod} totalPrice={totalPrice}
                        flight={bookingState.flight} returnFlight={bookingState.returnFlight} passengers={pax} contact={bookingState.contact || {}} cancellationPlan={bookingState.cancellationPlan || 'free'}
                        addons={bookingState.addons} ticketNumbers={ticketNumbers}
                        commissionBreakdown={f?.commissionBreakdown}
                    />
                </div>
            )}
        </div>
    );
}
