import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAppSettings } from '../context/AppSettings';
import { useAuth } from '../context/AuthContext';
import CheckoutHeader from '../components/CheckoutHeader';
import OtpContactSection from '../components/OtpContactSection';
import Navbar from '../components/Navbar';

const COMMON_AIRLINES: Record<string, string> = {
    'SV': 'Saudia', 'XY': 'flynas', 'F3': 'flyadeal', 'RX': 'Riyadh Air',
    '6E': 'IndiGo', 'AI': 'Air India', 'UK': 'Vistara', 'SG': 'SpiceJet',
    'I5': 'AirAsia India', 'G8': 'Go First', 'QP': 'Akasa Air', 'IX': 'Air India Express',
    'AA': 'American Airlines', 'DL': 'Delta Air Lines', 'UA': 'United Airlines',
    'BA': 'British Airways', 'LH': 'Lufthansa', 'AF': 'Air France', 'EK': 'Emirates',
    'QR': 'Qatar Airways', 'TK': 'Turkish Airlines', 'VS': 'Virgin Atlantic',
    'AC': 'Air Canada', 'FR': 'Ryanair', 'U2': 'easyJet',
    'B6': 'JetBlue', 'EI': 'Aer Lingus',
};

const CITY_NAMES: Record<string, string> = {
    'RUH': 'Riyadh', 'JED': 'Jeddah', 'DMM': 'Dammam', 'MED': 'Madinah', 'ULH': 'AlUla', 'AHB': 'Abha',
    'DEL': 'New Delhi', 'BOM': 'Mumbai', 'LHR': 'London Heathrow', 'DXB': 'Dubai',
    'NMI': 'Navi Mumbai', 'BLR': 'Bengaluru', 'CCU': 'Kolkata', 'MAA': 'Chennai',
    'HYD': 'Hyderabad', 'GOI': 'Goa', 'IST': 'Istanbul', 'SIN': 'Singapore',
    'JFK': 'New York JFK', 'LAX': 'Los Angeles', 'CDG': 'Paris CDG', 'DOH': 'Doha', 'CAI': 'Cairo',
};

const AIRPORT_NAMES: Record<string, string> = {
    'RUH': 'King Khalid International Airport',
    'JED': 'King Abdulaziz International Airport',
    'DMM': 'King Fahd International Airport',
    'MED': 'Prince Mohammad Bin Abdulaziz Intl Airport',
    'ULH': 'AlUla International Airport',
    'DEL': 'Indira Gandhi International Airport',
    'BOM': 'Mumbai Chhatrapati Shivaji Intl Airport',
    'NMI': 'Navi Mumbai International Airport',
    'LHR': 'Heathrow Airport',
    'DXB': 'Dubai International Airport',
    'BLR': 'Kempegowda International Airport',
    'IST': 'Istanbul Airport',
};

function getCityName(code: string): string { return CITY_NAMES[code] || code; }
function getAirportName(code: string): string { return AIRPORT_NAMES[code] || ''; }
function getAirlineName(code: string): string { return COMMON_AIRLINES[code] || code; }

/* ─── Flight Segment Card ─── */
function FlightSegmentCard({ flight, label }: { flight: any; label: string }) {
    const originCity = getCityName(flight.origin);
    const destCity = getCityName(flight.destination);
    const originAirport = getAirportName(flight.origin);
    const destAirport = getAirportName(flight.destination);
    const airlineName = getAirlineName(flight.airlineCode);

    return (
        <div className="mb-8 last:mb-0">
            {/* Section header */}
            <div className="mb-4">
                <h3 className="text-xl md:text-2xl font-black text-[#064E3B] tracking-tight">
                    {originCity} <span className="text-slate-300 font-medium mx-1">→</span> {destCity}
                </h3>
                <p className="text-sm text-slate-400 mt-1">
                    {flight.departureDate || label} • {flight.stops === 0 ? 'Non-stop' : `${flight.stops} stop`} • {flight.duration} • Economy
                </p>
            </div>

            {/* Airline + Baggage row */}
            <div className="flex items-center gap-3 mb-5">
                <img src={`https://images.kiwi.com/airlines/64/${flight.airlineCode}.png`} alt={airlineName} className="w-10 h-10 rounded-lg object-contain shadow-sm border border-slate-100"
                    onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }} />
                <div>
                    <div className="text-base font-bold text-slate-800">{airlineName} <span className="text-slate-300 font-normal mx-1">|</span> <span className="text-sm text-slate-500">{flight.flightNumbers?.split(',')[0] || flight.airlineCode}</span></div>
                    {flight.departureDate && <span className="text-xs px-2 py-0.5 bg-emerald-50 text-emerald-600 rounded-full font-semibold mt-0.5 inline-block">✈ 90% On-time</span>}
                </div>
                <div className="ml-auto flex items-center gap-5 text-sm text-slate-500">
                    <span className="flex items-center gap-1.5 bg-slate-50 px-3 py-1.5 rounded-lg border border-slate-100">
                        <svg className="w-4 h-4 text-[#D4AF37]" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" /></svg>
                        <span><strong className="text-slate-700">Cabin:</strong> 7 kg per adult</span>
                    </span>
                    {flight.baggage && (
                        <span className="flex items-center gap-1.5 bg-slate-50 px-3 py-1.5 rounded-lg border border-slate-100">
                            <svg className="w-4 h-4 text-[#D4AF37]" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 8h14M5 8a2 2 0 110-4h14a2 2 0 110 4M5 8v10a2 2 0 002 2h10a2 2 0 002-2V8m-9 4h4" /></svg>
                            <span><strong className="text-slate-700">Check in:</strong> {flight.baggage}</span>
                        </span>
                    )}
                </div>
            </div>

            {/* Timeline */}
            <div className="relative flex">
                <div className="flex flex-col items-center mr-5">
                    <div className="w-3.5 h-3.5 rounded-full bg-[#064E3B] border-2 border-[#D4AF37] z-10 shadow-sm" />
                    <div className="w-0.5 flex-1 bg-gradient-to-b from-[#064E3B] to-[#D4AF37]" />
                    <div className="w-3.5 h-3.5 rounded-full bg-[#D4AF37] border-2 border-[#064E3B] z-10 shadow-sm" />
                </div>
                <div className="flex-1">
                    {/* Departure */}
                    <div className="flex items-start justify-between mb-4">
                        <div>
                            <div className="flex items-baseline gap-3">
                                <span className="text-3xl font-black text-slate-900 tracking-tight">{flight.departureTime}</span>
                            </div>
                            <div className="text-sm text-slate-400 mt-1">{flight.departureDate || ''}</div>
                            <div className="text-base font-semibold text-slate-700 mt-0.5 whitespace-nowrap overflow-hidden text-ellipsis max-w-[200px] sm:max-w-none">{flight.origin} - {originCity}</div>
                            <div className="text-sm text-slate-400">{originAirport}</div>
                            {flight.segments?.[0]?.originTerminal && (
                                <div className="text-sm text-slate-400">Terminal {flight.segments[0].originTerminal}</div>
                            )}
                        </div>
                    </div>

                    {/* Duration pill */}
                    <div className="flex items-center gap-3 my-8 ml-4">
                        <div className="bg-slate-50 border border-slate-200 px-4 py-1.5 rounded-full text-sm font-medium text-slate-600 flex items-center gap-2 shadow-sm">
                            <svg className="w-4 h-4 text-[#D4AF37]" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                            {flight.duration}
                        </div>
                        <span className="text-sm text-slate-400">{flight.stops === 0 ? 'Non-stop' : `${flight.stops} stop`}</span>
                    </div>

                    {/* Arrival */}
                    <div className="flex items-start justify-between">
                        <div>
                            <div className="flex items-baseline gap-3">
                                <span className="text-3xl font-black text-slate-900 tracking-tight">{flight.arrivalTime}</span>
                            </div>
                            <div className="text-sm text-slate-400 mt-1">{flight.arrivalDate || ''}</div>
                            <div className="text-base font-semibold text-slate-700 mt-0.5 whitespace-nowrap overflow-hidden text-ellipsis max-w-[200px] sm:max-w-none">{flight.destination} - {destCity}</div>
                            <div className="text-sm text-slate-400">{destAirport}</div>
                            {flight.segments?.[flight.segments.length - 1]?.destinationTerminal && (
                                <div className="text-sm text-slate-400">Terminal {flight.segments[flight.segments.length - 1].destinationTerminal}</div>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}

/* ─── Cancellation Timeline ─── */
function CancellationTimeline({ flight, label }: { flight: any; label: string }) {
    return (
        <div className="mb-6 last:mb-0">
            <div className="flex justify-between items-center mb-3">
                <span className="text-base font-semibold text-slate-700">{flight.origin} - {flight.destination}</span>
            </div>
            <div className="text-center text-sm text-slate-400 mb-2 font-medium">
                {flight.fareRules?.refundable === true
                    ? `Refundable${flight.fareRules.cancelPenalty ? ` (${flight.fareRules.cancelPenalty})` : ''}`
                    : flight.fareRules?.refundable === false
                        ? 'Non Refundable'
                        : (flight.fareRules?.cancelPenalty || 'Airline Fare Rules Apply')}
            </div>
            <div className="relative h-2.5 bg-gradient-to-r from-emerald-500 via-[#D4AF37] to-[#94721b] rounded-full shadow-inner">
                <div className="absolute -left-1.5 -top-1 w-5 h-5 bg-emerald-500 rounded-full border-2 border-white shadow-md" />
                <div className="absolute -right-1.5 -top-1 w-5 h-5 bg-[#94721b] rounded-full border-2 border-white shadow-md" />
            </div>
            <div className="flex justify-between mt-3">
                <div className="text-sm text-slate-500"><div className="font-bold text-slate-700">Now</div></div>
                {label === 'return' && (
                    <div className="text-sm text-slate-500 text-center"><div className="font-bold text-slate-700">Outbound Departure</div></div>
                )}
                <div className="text-sm text-slate-500 text-right"><div className="font-bold text-slate-700">Departure</div><div>{flight.departureDate || ''}</div></div>
            </div>
        </div>
    );
}

/* ═══════════════════════════════════════════════════════════ */
export default function FlightBookingPage() {
    const location = useLocation();
    const navigate = useNavigate();
    const { convertPrice } = useAppSettings();
    const { user, updateProfile } = useAuth();

    const flight = location.state?.flight || {
        origin: 'DEL', destination: 'BOM', departureTime: '22:55', arrivalTime: '01:15',
        price: '48.00', airlineCode: 'SG', flightNumbers: 'SG 9511',
        duration: '2h 20m', stops: 0, departureDate: '', arrivalDate: '',
    };
    const returnFlight = location.state?.returnFlight || null;
    const isRoundTrip = !!returnFlight;
    const isMulticity = location.state?.isMulticity || false;
    const allLegs = location.state?.allLegs || [];
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [bookingSuccess] = useState(false);

    // Form state
    const [passengers, setPassengers] = useState([
        { title: '', firstName: '', lastName: '', gender: '', dob: '', nationality: 'Saudi Arabia', passportNo: '', passportExpiry: '', frequentFlyer: '', mealRequest: '', wheelchair: false }
    ]);
    const [children, setChildren] = useState<{ firstName: string; lastName: string; gender: string; dob: string; nationality: string }[]>([]);
    const [infants, setInfants] = useState<{ firstName: string; lastName: string; gender: string; dob: string; nationality: string }[]>([]);
    const [agreeTerms, setAgreeTerms] = useState(false);
    const [email, setEmail] = useState('');
    const [phone, setPhone] = useState('');
    const [altPhone, setAltPhone] = useState('');
    const [countryCode, setCountryCode] = useState('+966');
    const [emailVerified, setEmailVerified] = useState(false);
    const [phoneVerified, setPhoneVerified] = useState(false);
    const [promoCode, setPromoCode] = useState('');

    // Validation
    const [errors, setErrors] = useState<Record<string, string>>({});
    const [showErrors, setShowErrors] = useState(false);

    // Cancellation protection
    const [cancellationPlan, setCancellationPlan] = useState<'free' | 'flex' | 'none'>('free');

    // Progressive Accordion State
    const [activeStep, setActiveStep] = useState(1);

    useEffect(() => { window.scrollTo(0, 0); }, []);

    const validateTravellers = () => {
        const errs: Record<string, string> = {};
        passengers.forEach((p, i) => {
            if (!p.title) errs[`title_${i}`] = 'Title is required';
            if (!p.firstName.trim()) errs[`firstName_${i}`] = 'First name is required';
            else if (/\d/.test(p.firstName)) errs[`firstName_${i}`] = 'Name cannot contain numbers';
            if (!p.lastName.trim()) errs[`lastName_${i}`] = 'Last name is required';
            else if (/\d/.test(p.lastName)) errs[`lastName_${i}`] = 'Name cannot contain numbers';
            if (!p.gender) errs[`gender_${i}`] = 'Gender is required';
            if (!p.dob) errs[`dob_${i}`] = 'Date of birth is required';
        });
        return errs;
    };

    const validate = () => {
        const errs: Record<string, string> = {};
        const travErrs = validateTravellers();
        Object.assign(errs, travErrs);

        if (!email.trim()) errs.email = 'Email is required';
        else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errs.email = 'Enter a valid email';
        else if (!emailVerified) errs.email = 'Please verify your email with OTP';
        if (!phone.trim()) errs.phone = 'Phone number is required';
        else if (!phoneVerified) errs.phone = 'Please verify your phone with OTP';
        if (!agreeTerms) errs.terms = 'You must agree to the terms and conditions';
        return errs;
    };

    const handleBooking = (e: React.FormEvent) => {
        e.preventDefault();
        const errs = validate();
        setErrors(errs);
        setShowErrors(true);
        if (Object.keys(errs).length > 0) {
            setTimeout(() => {
                const el = document.querySelector('.field-error');
                el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
            }, 50);
            return;
        }
        setIsSubmitting(true);
        setTimeout(() => {
            setIsSubmitting(false);
            navigate('/addons', {
                state: {
                    flight,
                    returnFlight,
                    isRoundTrip,
                    isMulticity,
                    allLegs,
                    passenger: passengers,
                    children,
                    infants,
                    contact: { email, phone: `${countryCode}${phone.replace(/\D/g, '')}`, altPhone: altPhone ? `${countryCode}${altPhone.replace(/\D/g, '')}` : '' },
                    cancellationPlan,
                },
            });
        }, 800);
    };

    const errCls = (field: string) =>
        showErrors && errors[field]
            ? 'border-rose-400 ring-2 ring-rose-500/20 focus:ring-rose-500/30 focus:border-rose-400 field-error'
            : 'border-[#E6DEC8] focus:ring-[#0B4232]/20 focus:border-[#0B4232]';

    // ── Price calculations ──
    let totalFlightPrice = 0;
    if (isMulticity && allLegs.length > 0) {
        totalFlightPrice = allLegs.reduce((sum: number, leg: any) => sum + (parseFloat(leg?.price) || 0), 0);
    } else {
        const outboundPrice = parseFloat(flight.price) || 0;
        const returnPrice = returnFlight ? (parseFloat(returnFlight.price) || 0) : 0;
        totalFlightPrice = outboundPrice + returnPrice;
    }

    const numPassengers = passengers.length + children.length;
    const numInfants = infants.length;
    const baseFare = (totalFlightPrice * 0.82) * numPassengers + (totalFlightPrice * 0.1) * numInfants;
    const taxes = (totalFlightPrice * 0.18) * numPassengers;
    const cancellationFee = (cancellationPlan === 'free' ? 5.79 : cancellationPlan === 'flex' ? 8.79 : 0) * (numPassengers + numInfants);
    const totalPrice = (totalFlightPrice * numPassengers) + (totalFlightPrice * 0.1 * numInfants) + cancellationFee;

    if (bookingSuccess) {
        return (
            <div className="min-h-screen bg-[#FAF7F0] flex items-center justify-center p-6">
                <div className="bg-white border border-[#E6DEC8] shadow-xl p-12 rounded-3xl text-center max-w-md w-full relative overflow-hidden">
                    <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-[#0B4232] via-[#C4942E] to-[#0B4232]" />
                    <div className="w-20 h-20 bg-[#EDF5F2] border border-[#C6DED5] text-[#0B4232] rounded-full flex items-center justify-center mx-auto mb-8">
                        <svg className="w-10 h-10" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" /></svg>
                    </div>
                    <h2 className="font-display text-4xl font-bold text-[#0F241D] mb-3">Booking Confirmed</h2>
                    <p className="text-[#4F635B] mb-10 text-base">Your confirmation has been sent to <strong className="text-[#0B4232]">{email || 'your email'}</strong>.</p>
                    <button onClick={() => navigate('/')} className="w-full bg-[#0B4232] text-white px-6 py-4 rounded-xl font-bold uppercase tracking-wider shadow-md hover:bg-[#083326] transition-all text-sm">Back to Home</button>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-[#FAF7F0] pb-32 font-sans text-[#0F241D] relative overflow-x-hidden">
            <div className="relative z-50">
                <Navbar />
            </div>

            <div className="relative z-40">
                <CheckoutHeader currentStep={3} />
            </div>

            <div className="relative z-40 max-w-[1440px] mx-auto px-6 lg:px-12 mt-6">
                {showErrors && Object.keys(errors).length > 0 && (
                    <div className="bg-rose-50 border border-rose-200 rounded-2xl p-5 flex items-start gap-3">
                        <svg className="w-6 h-6 text-rose-600 shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.34 16.5c-.77.833.192 2.5 1.732 2.5z" /></svg>
                        <div>
                            <div className="text-base font-bold text-rose-800">Please complete required passenger details</div>
                            <div className="text-sm text-rose-700 mt-1">{Object.values(errors).join(' · ')}</div>
                        </div>
                    </div>
                )}
            </div>

            <main className="max-w-[1440px] mx-auto px-6 lg:px-12 py-10 relative z-10">
                <div className="flex flex-col lg:flex-row gap-10 items-start">
                    <div className="flex-1 space-y-8 w-full min-w-0">
                        {/* 1. PASSENGERS */}
                        <section className="bg-white border border-[#E6DEC8] shadow-sm rounded-3xl p-8">
                            <div className="flex items-center gap-4 mb-8">
                                <div className="w-10 h-10 rounded-full bg-[#0B4232] text-white flex items-center justify-center font-black text-base shadow-sm">1</div>
                                <h2 className="font-display text-3xl font-bold text-[#0F241D] tracking-tight">Passenger Details</h2>
                            </div>

                            <div className="space-y-6">
                                <div className="flex items-center justify-between border-b border-[#EFE9DB] pb-3">
                                    <div>
                                        <h3 className="text-lg font-bold text-[#0F241D]">Adults</h3>
                                        <p className="text-xs text-[#5B6E66]">12 years or older — enter details exactly as shown on passport</p>
                                    </div>
                                    <button type="button" onClick={() => setPassengers([...passengers, { title: '', firstName: '', lastName: '', gender: '', dob: '', nationality: 'Saudi Arabia', passportNo: '', passportExpiry: '', frequentFlyer: '', mealRequest: '', wheelchair: false }])} className="text-xs font-bold uppercase tracking-wider text-white bg-[#0B4232] px-4 py-2.5 rounded-xl hover:bg-[#083326] transition">
                                        + Add Adult
                                    </button>
                                </div>

                                {passengers.map((p, idx) => (
                                    <div key={idx} className="bg-[#FAF7F0] border border-[#E6DEC8] rounded-2xl p-6 relative">
                                        {passengers.length > 1 && (
                                            <button type="button" onClick={() => setPassengers(passengers.filter((_, i) => i !== idx))} className="absolute top-4 right-4 text-xs font-bold text-rose-600 hover:bg-rose-50 border border-rose-200 px-3 py-1.5 rounded-lg">Remove</button>
                                        )}
                                        <h4 className="text-sm font-bold text-[#0B4232] mb-4 flex items-center gap-2">
                                            <div className="w-6 h-6 bg-[#FAF2DE] text-[#9C721B] border border-[#E6D19C] rounded-full flex items-center justify-center text-xs">👤</div> Passenger {idx + 1}
                                        </h4>
                                        <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
                                            <div className="md:col-span-2">
                                                <label className="text-xs font-bold text-[#0B4232] mb-1.5 block uppercase tracking-wider">Title *</label>
                                                <select value={p.title} onChange={e => { const newP = [...passengers]; newP[idx].title = e.target.value; setPassengers(newP); }} className={`w-full bg-white text-[#0F241D] border rounded-xl px-3 py-3 text-sm focus:ring-2 outline-none transition ${errCls(`title_${idx}`)}`}>
                                                    <option value="" disabled>Select</option>
                                                    <option value="Mr">Mr</option><option value="Mrs">Mrs</option><option value="Ms">Ms</option><option value="Dr">Dr</option>
                                                </select>
                                            </div>
                                            <div className="md:col-span-5">
                                                <label className="text-xs font-bold text-[#0B4232] mb-1.5 block uppercase tracking-wider">First &amp; Middle Name *</label>
                                                <input type="text" placeholder="As on passport" value={p.firstName} onChange={e => { const newP = [...passengers]; newP[idx].firstName = e.target.value; setPassengers(newP); }} className={`w-full bg-white text-[#0F241D] placeholder:text-[#8E9B95] border rounded-xl px-4 py-3 text-sm focus:ring-2 outline-none transition ${errCls(`firstName_${idx}`)}`} />
                                            </div>
                                            <div className="md:col-span-5">
                                                <label className="text-xs font-bold text-[#0B4232] mb-1.5 block uppercase tracking-wider">Last Name *</label>
                                                <input type="text" placeholder="As on passport" value={p.lastName} onChange={e => { const newP = [...passengers]; newP[idx].lastName = e.target.value; setPassengers(newP); }} className={`w-full bg-white text-[#0F241D] placeholder:text-[#8E9B95] border rounded-xl px-4 py-3 text-sm focus:ring-2 outline-none transition ${errCls(`lastName_${idx}`)}`} />
                                            </div>
                                            <div className="md:col-span-4 mt-2">
                                                <label className="text-xs font-bold text-[#0B4232] mb-1.5 block uppercase tracking-wider">Gender *</label>
                                                <select value={p.gender} onChange={e => { const newP = [...passengers]; newP[idx].gender = e.target.value; setPassengers(newP); }} className={`w-full bg-white text-[#0F241D] border rounded-xl px-3 py-3 text-sm focus:ring-2 outline-none transition ${errCls(`gender_${idx}`)}`}>
                                                    <option value="" disabled>Select</option>
                                                    <option value="Male">Male</option><option value="Female">Female</option>
                                                </select>
                                            </div>
                                            <div className="md:col-span-4 mt-2">
                                                <label className="text-xs font-bold text-[#0B4232] mb-1.5 block uppercase tracking-wider">Date of Birth *</label>
                                                <input type="date" value={p.dob} onChange={e => { const newP = [...passengers]; newP[idx].dob = e.target.value; setPassengers(newP); }} className={`w-full bg-white text-[#0F241D] border rounded-xl px-4 py-3 text-sm focus:ring-2 outline-none transition ${errCls(`dob_${idx}`)}`} />
                                            </div>
                                            <div className="md:col-span-4 mt-2">
                                                <label className="text-xs font-bold text-[#0B4232] mb-1.5 block uppercase tracking-wider">Nationality *</label>
                                                <select value={p.nationality} onChange={e => { const newP = [...passengers]; newP[idx].nationality = e.target.value; setPassengers(newP); }} className="w-full bg-white text-[#0F241D] border border-[#E6DEC8] rounded-xl px-3 py-3 text-sm focus:ring-2 focus:ring-[#0B4232]/20 outline-none transition">
                                                    <option value="Saudi Arabia">🇸🇦 Saudi Arabia</option>
                                                    <option value="United Arab Emirates">🇦🇪 UAE</option>
                                                    <option value="Qatar">🇶🇦 Qatar</option>
                                                    <option value="Kuwait">🇰🇼 Kuwait</option>
                                                    <option value="Bahrain">🇧🇭 Bahrain</option>
                                                    <option value="United Kingdom">🇬🇧 UK</option>
                                                    <option value="India">🇮🇳 India</option>
                                                    <option value="United States">🇺🇸 USA</option>
                                                </select>
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </section>

                        {/* 2. CONTACT DETAILS */}
                        <section className="bg-white border border-[#E6DEC8] shadow-sm rounded-3xl p-8">
                            <div className="flex items-center gap-4 mb-6">
                                <div className="w-10 h-10 rounded-full bg-[#0B4232] text-white flex items-center justify-center font-black text-base shadow-sm">2</div>
                                <h2 className="font-display text-3xl font-bold text-[#0F241D] tracking-tight">Contact &amp; Verification</h2>
                            </div>

                            <OtpContactSection
                                email={email} setEmail={setEmail}
                                phone={phone} setPhone={setPhone}
                                altPhone={altPhone} setAltPhone={setAltPhone}
                                countryCode={countryCode} setCountryCode={setCountryCode}
                                emailVerified={emailVerified} setEmailVerified={setEmailVerified}
                                phoneVerified={phoneVerified} setPhoneVerified={setPhoneVerified}
                                showErrors={showErrors} errors={errors} errCls={errCls}
                            />
                        </section>
                    </div>

                    {/* RIGHT COLUMN: ITINERARY & SUMMARY */}
                    <div className="w-full lg:w-[420px] shrink-0 lg:sticky lg:top-28 space-y-6">
                        <div className="bg-white border border-[#E6DEC8] rounded-3xl shadow-md overflow-hidden relative">
                            <div className="bg-[#0B4232] px-7 py-5 text-white flex items-center justify-between">
                                <h3 className="font-display text-2xl font-bold">Trip Summary</h3>
                                <span className="text-xs font-bold text-[#E8C56E] uppercase tracking-wider">SAR Checkout</span>
                            </div>

                            <div className="p-7">
                                <div className="flex items-center justify-between bg-[#FAF7F0] rounded-2xl p-4 mb-4 border border-[#E6DEC8]">
                                    <div className="flex flex-col">
                                        <span className="font-display text-3xl font-bold text-[#0F241D]">{flight.origin}</span>
                                        <span className="text-xs text-[#5B6E66]">{flight.departureTime}</span>
                                    </div>
                                    <div className="flex-1 px-4 flex flex-col items-center">
                                        <span className="text-[10px] text-[#5B6E66] mb-1 font-medium">{flight.duration} · {flight.stops === 0 ? 'Direct' : `${flight.stops} stop`}</span>
                                        <div className="w-full h-[1px] border-t border-dashed border-[#C4942E] relative">
                                            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-[#0B4232] text-base bg-[#FAF7F0] px-1.5">✈</div>
                                        </div>
                                    </div>
                                    <div className="flex flex-col items-end">
                                        <span className="font-display text-3xl font-bold text-[#0F241D]">{flight.destination}</span>
                                        <span className="text-xs text-[#5B6E66]">{flight.arrivalTime}</span>
                                    </div>
                                </div>

                                <div className="text-xs text-[#4F635B] mb-6 px-1 flex items-center justify-between">
                                    <span className="flex items-center gap-2 font-semibold">
                                        <span className="w-5 h-5 rounded bg-white border border-[#E6DEC8] p-0.5 inline-flex"><img src={`https://images.kiwi.com/airlines/32/${flight.airlineCode}.png`} className="w-full h-full object-contain" /></span>
                                        {flight.airlineCode} · {flight.flightNumbers}
                                    </span>
                                    <span className="text-[#9C721B] font-bold">{flight.departureDate}</span>
                                </div>

                                <div className="border-t border-[#EFE9DB] pt-5 space-y-3 text-sm">
                                    <div className="flex justify-between items-center text-[#4F635B]">
                                        <span>Base Fare ({numPassengers}x)</span>
                                        <span className="font-bold text-[#0F241D]">{convertPrice(baseFare.toFixed(2), flight.currency)}</span>
                                    </div>
                                    <div className="flex justify-between items-center text-[#4F635B]">
                                        <span>Taxes &amp; Airport Fees</span>
                                        <span className="font-bold text-[#0F241D]">{convertPrice(taxes.toFixed(2), flight.currency)}</span>
                                    </div>
                                </div>

                                <div className="border-t border-[#E6DEC8] mt-5 pt-5 flex justify-between items-end">
                                    <div>
                                        <div className="text-[11px] text-[#9C721B] font-extrabold mb-1 uppercase tracking-wider">Total Price</div>
                                        <div className="font-display text-4xl font-bold text-[#0B4232] tracking-tight">{convertPrice(totalPrice.toFixed(2), flight.currency)}</div>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Promo Code */}
                        <div className="bg-white border border-[#E6DEC8] shadow-sm rounded-3xl p-6">
                            <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#0B4232] mb-3">Promo Code</h3>
                            <div className="relative">
                                <input type="text" placeholder="Enter promo code" value={promoCode} onChange={e => setPromoCode(e.target.value)} className="w-full bg-[#FAF7F0] border border-[#E6DEC8] rounded-xl px-4 py-3 text-sm text-[#0F241D] placeholder:text-[#8E9B95] focus:border-[#0B4232] outline-none pr-24" />
                                <button type="button" className="absolute right-1.5 top-1.5 bottom-1.5 bg-[#0B4232] text-white text-xs font-bold px-4 rounded-lg hover:bg-[#083326] transition">Apply</button>
                            </div>
                        </div>

                        {/* Terms & Submit */}
                        <div className="bg-white border border-[#E6DEC8] shadow-sm rounded-3xl p-6">
                            <label className="flex items-start gap-3 cursor-pointer group mb-6">
                                <input type="checkbox" checked={agreeTerms} onChange={e => setAgreeTerms(e.target.checked)} className="w-5 h-5 rounded border-[#D4C7A9] bg-white text-[#0B4232] accent-[#0B4232] mt-0.5 shrink-0" />
                                <span className={`text-xs leading-relaxed ${showErrors && !agreeTerms ? 'text-rose-600 font-semibold' : 'text-[#4F635B]'}`}>
                                    I agree to the <a href="#" className="text-[#0B4232] font-semibold underline decoration-dotted">Fare Rules</a> &amp; <a href="#" className="text-[#0B4232] font-semibold underline decoration-dotted">Privacy Policy</a>.
                                </span>
                            </label>

                            <button onClick={handleBooking} disabled={isSubmitting || !agreeTerms || !emailVerified || !phoneVerified} className="w-full bg-[#0B4232] hover:bg-[#083326] text-white font-bold px-6 py-4 rounded-xl shadow-md transition-all disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-2 text-sm uppercase tracking-wider">
                                {isSubmitting ? 'Saving...' : 'Continue to Extras →'}
                            </button>
                            <div className="mt-4 flex items-center justify-center gap-3 text-[10px] font-bold text-[#5B6E66]">
                                <span className="border border-[#E6DEC8] bg-[#FAF7F0] px-2.5 py-1 rounded">mada</span>
                                <span className="border border-[#E6DEC8] bg-[#FAF7F0] px-2.5 py-1 rounded">VISA</span>
                                <span className="border border-[#E6DEC8] bg-[#FAF7F0] px-2.5 py-1 rounded">Apple Pay</span>
                            </div>
                        </div>
                    </div>
                </div>
            </main>
        </div>
    );
}
