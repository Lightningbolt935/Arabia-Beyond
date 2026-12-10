import { useLocation, useNavigate } from 'react-router-dom';
import { useAppSettings } from '../context/AppSettings';
import CheckoutHeader from '../components/CheckoutHeader';
import Navbar from '../components/Navbar';

const CITY_NAMES: Record<string, string> = {
    'RUH': 'Riyadh', 'JED': 'Jeddah', 'DMM': 'Dammam', 'MED': 'Madinah', 'ULH': 'AlUla',
    'DEL': 'New Delhi', 'BOM': 'Mumbai', 'LHR': 'London Heathrow', 'DXB': 'Dubai',
    'BLR': 'Bengaluru', 'CCU': 'Kolkata', 'MAA': 'Chennai', 'IST': 'Istanbul',
    'SIN': 'Singapore', 'JFK': 'New York JFK', 'LAX': 'Los Angeles', 'CDG': 'Paris CDG',
};
const AIRLINES: Record<string, string> = {
    'SV': 'Saudia', 'XY': 'flynas', 'F3': 'flyadeal', 'RX': 'Riyadh Air',
    'BA': 'British Airways', 'TK': 'Turkish Airlines', 'EK': 'Emirates', 'AI': 'Air India',
    '6E': 'IndiGo', 'LH': 'Lufthansa', 'AF': 'Air France', 'QR': 'Qatar Airways',
    'SG': 'SpiceJet', 'AA': 'American Airlines', 'DL': 'Delta', 'UA': 'United',
    'FR': 'Ryanair', 'U2': 'easyJet', 'VS': 'Virgin Atlantic',
};

interface FareTier {
    id: string;
    name: string;
    subtitle: string;
    tag: string;
    tagClass: string;
    price: number;
    features: { label: string; included: boolean; detail?: string }[];
    recommended?: boolean;
}

export default function FareSelectPage() {
    const location = useLocation();
    const navigate = useNavigate();
    const { convertPrice } = useAppSettings();

    const { flight, returnFlight, isRoundTrip, isMulticity, allLegs } = location.state || {};
    const f = flight || { origin: 'RUH', destination: 'LHR', departureTime: '10:15', arrivalTime: '14:30', price: '326', currency: 'GBP', airlineCode: 'SV', flightNumbers: 'SV111', duration: '6h 50m', stops: 0 };
    const basePrice = parseFloat(f.price) || 326;

    const tiers: FareTier[] = [
        {
            id: 'basic',
            name: 'Light',
            subtitle: 'Hand Baggage Only',
            tag: 'BEST VALUE',
            tagClass: 'bg-[#FAF7F0] text-[#0B4232] border-b border-[#E6DEC8]',
            price: basePrice,
            features: [
                { label: 'Cabin bag (40×20×25cm)', included: true, detail: 'Under seat' },
                { label: 'Check-in baggage', included: false, detail: 'Not included' },
                { label: 'Seat selection', included: false, detail: 'Assigned at check-in' },
                { label: 'Flight changes', included: false, detail: 'Not permitted' },
                { label: 'Refundable', included: false, detail: 'Non-refundable' },
                { label: 'Priority boarding', included: false },
                { label: 'In-flight dining', included: false },
            ],
        },
        {
            id: 'flex',
            name: 'Flex',
            subtitle: 'Checked Bag & Changes',
            tag: 'RECOMMENDED',
            tagClass: 'bg-[#0B4232] text-white',
            price: Math.round(basePrice * 1.22),
            recommended: true,
            features: [
                { label: 'Cabin bag (40×20×25cm)', included: true, detail: 'Under seat + overhead bin' },
                { label: 'Check-in baggage (23kg)', included: true, detail: '1 checked bag' },
                { label: 'Seat selection', included: true, detail: 'Standard cabin seats' },
                { label: 'Flight changes', included: true, detail: 'Free schedule adjustments' },
                { label: 'Refundable', included: false, detail: 'Credit voucher available' },
                { label: 'Priority boarding', included: true },
                { label: 'In-flight dining', included: false },
            ],
        },
        {
            id: 'premium',
            name: 'First & Business',
            subtitle: 'Full Flexibility & Lounge',
            tag: 'FULL FLEXIBILITY',
            tagClass: 'bg-[#C4942E] text-white',
            price: Math.round(basePrice * 1.52),
            features: [
                { label: 'Cabin bag (40×20×25cm)', included: true, detail: 'Dedicated overhead space' },
                { label: 'Check-in baggage (2×23kg)', included: true, detail: '2 checked bags' },
                { label: 'Seat selection', included: true, detail: 'All seats incl. extra legroom' },
                { label: 'Flight changes', included: true, detail: 'Unlimited free changes' },
                { label: 'Refundable', included: true, detail: 'Full refund before departure' },
                { label: 'Priority boarding & lounge', included: true },
                { label: 'In-flight dining', included: true, detail: 'Warm meals & Arabic coffee' },
            ],
        },
    ];

    const handleSelect = (tier: FareTier) => {
        navigate('/book', {
            state: {
                flight: f,
                returnFlight,
                isRoundTrip,
                isMulticity,
                allLegs,
                selectedFare: tier.id,
                farePrice: tier.price,
            },
        });
    };

    return (
        <div className="min-h-screen bg-[#FAF7F0] font-sans text-[#0F241D] relative overflow-x-hidden">
            <div className="relative z-50">
                <Navbar />
            </div>

            <div className="relative z-10">
                <CheckoutHeader currentStep={2} />

                <main className="max-w-6xl mx-auto px-6 lg:px-12 py-12">
                    <div className="mb-10 text-center">
                        <span className="inline-block text-[11px] font-extrabold uppercase tracking-[0.2em] text-[#9C721B] mb-2">
                            Step 2 · Fare Options
                        </span>
                        <h1 className="font-display text-4xl md:text-5xl font-bold text-[#0F241D] tracking-tight mb-5">
                            Choose Your Fare
                        </h1>
                        <div className="inline-flex items-center justify-center gap-3 text-xs font-bold text-[#4F635B] uppercase tracking-wider bg-white border border-[#E6DEC8] shadow-sm px-5 py-2.5 rounded-full">
                            <span className="flex items-center gap-2 text-[#0F241D]">
                                <span className="w-6 h-6 rounded-lg bg-white border border-[#E6DEC8] p-0.5 flex items-center justify-center">
                                    <img src={`https://images.kiwi.com/airlines/64/${f.airlineCode}.png`} alt="" className="w-full h-full object-contain" />
                                </span>
                                {AIRLINES[f.airlineCode] || f.airlineCode}
                            </span>
                            <span className="text-[#C4942E]">·</span>
                            <span className="text-[#0B4232] font-extrabold">{CITY_NAMES[f.origin] || f.origin} → {CITY_NAMES[f.destination] || f.destination}</span>
                        </div>
                    </div>

                    {/* Flight Segment Boarding Strip */}
                    <div className="bg-white border border-[#E6DEC8] shadow-sm rounded-3xl p-8 mb-10">
                        <div className="flex flex-col md:flex-row items-center gap-10">
                            <div className="flex-1 w-full">
                                <div className="flex items-center justify-between">
                                    <div className="text-left">
                                        <div className="font-display text-3xl md:text-4xl font-bold text-[#0F241D] leading-none">{f.departureTime}</div>
                                        <div className="text-xs font-black text-[#0B4232] uppercase tracking-[0.18em] mt-2">{f.origin}</div>
                                    </div>

                                    <div className="flex-1 flex flex-col items-center px-6 md:px-12">
                                        <span className="text-[11px] text-[#5B6E66] font-bold uppercase tracking-wider mb-3">{f.duration}</span>
                                        <div className="w-full h-px bg-[#D9CEB4] relative">
                                            <div className="absolute top-1/2 left-0 -translate-y-1/2 w-2.5 h-2.5 rounded-full border-2 border-[#C4942E] bg-white" />
                                            <div className="absolute top-1/2 right-0 -translate-y-1/2 w-2.5 h-2.5 rounded-full bg-[#0B4232]" />
                                            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-white px-2 text-[#0B4232] text-base">✈</div>
                                        </div>
                                        <span className={`text-[10px] font-extrabold uppercase tracking-wider mt-3 ${f.stops === 0 ? 'text-emerald-700' : 'text-[#9C721B]'}`}>
                                            {f.stops === 0 ? 'Direct Flight' : `${f.stops} Stop`}
                                        </span>
                                    </div>

                                    <div className="text-right">
                                        <div className="font-display text-3xl md:text-4xl font-bold text-[#0F241D] leading-none">{f.arrivalTime}</div>
                                        <div className="text-xs font-black text-[#0B4232] uppercase tracking-[0.18em] mt-2">{f.destination}</div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Fare Tier Cards */}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-7">
                        {tiers.map((tier) => (
                            <div
                                key={tier.id}
                                className={`relative bg-white rounded-3xl transition-all duration-300 hover:-translate-y-1.5 group overflow-hidden flex flex-col border ${
                                    tier.recommended
                                        ? 'border-[#0B4232] shadow-[0_20px_50px_rgba(11,66,50,0.14)] ring-2 ring-[#C4942E]/40'
                                        : 'border-[#E6DEC8] hover:border-[#C4942E] shadow-sm'
                                }`}
                            >
                                <div className={`${tier.tagClass} text-[10px] font-extrabold tracking-[0.2em] uppercase text-center py-3 px-6`}>
                                    {tier.tag}
                                </div>

                                <div className="p-8 pb-6 text-center border-b border-[#EFE9DB]">
                                    <p className="text-[11px] font-bold uppercase tracking-wider text-[#9C721B] mb-1">{tier.subtitle}</p>
                                    <h3 className="font-display text-3xl font-bold text-[#0F241D] mb-4 tracking-tight">{tier.name}</h3>
                                    <div className="flex items-baseline justify-center gap-1.5">
                                        <span className="font-display text-4xl font-bold text-[#0B4232] tracking-tight">
                                            {convertPrice(tier.price.toFixed(2), f.currency || 'GBP')}
                                        </span>
                                        <span className="text-[11px] text-[#5B6E66] font-bold uppercase tracking-wider">/ passenger</span>
                                    </div>
                                    {tier.id !== 'basic' && (
                                        <div className="text-[11px] font-bold text-emerald-700 uppercase tracking-wider mt-2.5">
                                            +{convertPrice((tier.price - basePrice).toFixed(2), f.currency || 'GBP')} Upgrade
                                        </div>
                                    )}
                                </div>

                                <div className="p-8 space-y-4 flex-1">
                                    {tier.features.map((feat, i) => (
                                        <div key={i} className="flex items-start gap-3">
                                            {feat.included ? (
                                                <div className="w-5 h-5 bg-[#EDF5F2] rounded-lg flex items-center justify-center shrink-0 mt-0.5 border border-[#C6DED5]">
                                                    <svg className="w-3 h-3 text-[#0B4232]" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" /></svg>
                                                </div>
                                            ) : (
                                                <div className="w-5 h-5 bg-[#FAF7F0] rounded-lg flex items-center justify-center shrink-0 mt-0.5 border border-[#E6DEC8]">
                                                    <svg className="w-3 h-3 text-[#B6B1A4]" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12" /></svg>
                                                </div>
                                            )}
                                            <div>
                                                <div className={`text-xs font-bold tracking-wide ${feat.included ? 'text-[#0F241D]' : 'text-[#9CA7A2] line-through'}`}>{feat.label}</div>
                                                {feat.detail && <div className="text-[11px] font-medium text-[#5B6E66] mt-0.5">{feat.detail}</div>}
                                            </div>
                                        </div>
                                    ))}
                                </div>

                                <div className="p-8 pt-0">
                                    <button
                                        onClick={() => handleSelect(tier)}
                                        className={`w-full py-4 rounded-2xl font-bold text-xs uppercase tracking-wider transition-all duration-300 flex items-center justify-center gap-3 ${
                                            tier.recommended || tier.id === 'premium'
                                                ? 'bg-[#0B4232] text-white hover:bg-[#083326] shadow-md'
                                                : 'bg-[#FAF7F0] text-[#0B4232] hover:bg-[#0B4232] hover:text-white border border-[#E6DEC8]'
                                        }`}
                                    >
                                        Select {tier.name}
                                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M14 5l7 7-7 7" /></svg>
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>

                    <div className="mt-12 text-center">
                        <div className="inline-flex items-center gap-3 bg-white border border-[#E6DEC8] shadow-sm px-6 py-3 rounded-full">
                            <span className="text-[#C4942E] text-base">🛡️</span>
                            <p className="text-xs font-bold text-[#4F635B]">
                                All taxes included · Regulated by the Saudi Ministry of Tourism &amp; IATA
                            </p>
                        </div>
                    </div>
                </main>
            </div>
        </div>
    );
}
