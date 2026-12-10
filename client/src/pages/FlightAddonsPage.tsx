import { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAppSettings } from '../context/AppSettings';
import CheckoutHeader from '../components/CheckoutHeader';
import Navbar from '../components/Navbar';

// ── Types ──
type SeatStatus = 'free' | 'mid' | 'premium' | 'exit' | 'taken';

function getAircraftLayout(aircraftCode: string) {
    const code = (aircraftCode || '').toUpperCase();
    if (code.includes('777') || code.includes('380') || code.includes('747')) {
        return { rows: 40, cols: ['K', 'J', 'H', '', 'G', 'F', 'E', 'D', '', 'C', 'B', 'A'] }; // 3-4-3
    } else if (code.includes('787') || code.includes('350')) {
        return { rows: 35, cols: ['J', 'H', 'G', '', 'F', 'E', 'D', '', 'C', 'B', 'A'] }; // 3-3-3
    } else if (code.includes('767')) {
        return { rows: 30, cols: ['G', 'F', '', 'E', 'D', 'C', '', 'B', 'A'] }; // 2-3-2
    } else if (code.includes('220') || code.includes('E90') || code.includes('E75')) {
        return { rows: 20, cols: ['D', 'C', '', 'B', 'A'] }; // 2-2
    } else if (code.includes('ATR') || code.includes('DH8') || code.includes('190')) {
        return { rows: 15, cols: ['D', 'C', '', 'B', 'A'] }; // 2-2
    }
    return { rows: 30, cols: ['F', 'E', 'D', '', 'C', 'B', 'A'] }; // 3-3
}

function generateSeats(rows: number, cols: string[]) {
    const seats: Record<string, SeatStatus> = {};
    for (let r = 1; r <= rows; r++) {
        cols.forEach(col => {
            if (!col) return;
            const key = `${col}${r}`;
            const rand = Math.random();
            if (rand < 0.25) seats[key] = 'taken';
            else if (r <= 3) seats[key] = 'premium';
            else if (r === 10 || r === 11) seats[key] = 'exit';
            else if (rand < 0.45) seats[key] = 'mid';
            else seats[key] = 'free';
        });
    }
    return seats;
}

const MEALS = [
    { id: 1, name: 'Paneer Bhurji Roll', price: 5.74, img: 'https://images.unsplash.com/photo-1565557623262-b51c2513a641?w=400&h=400&fit=crop', veg: true, airlines: ['SG', '6E', 'AI', 'UK'] },
    { id: 2, name: 'Vegetable Biryani', price: 7.24, img: 'https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?w=400&h=400&fit=crop', veg: true, airlines: ['SG', '6E', 'AI', 'UK', 'TK', 'EK'] },
    { id: 3, name: 'Chicken Tikka Roll', price: 5.74, img: 'https://images.unsplash.com/photo-1599487488170-d11ec9c172f0?w=400&h=400&fit=crop', veg: false, airlines: ['SG', '6E', 'AI', 'UK', 'BA'] },
    { id: 4, name: 'Chicken Biryani', price: 7.24, img: 'https://images.unsplash.com/photo-1589302168068-964664d93dc0?w=400&h=400&fit=crop', veg: false, airlines: ['SG', '6E', 'AI', 'UK', 'TK', 'EK'] },
    { id: 5, name: 'Cheese & Tomato Sandwich', price: 5.20, img: 'https://images.unsplash.com/photo-1528736235302-52922df5c122?w=400&h=400&fit=crop', veg: true, airlines: ['BA', 'AF', 'LH', 'TK', 'FR', 'U2', 'W9'] },
    { id: 6, name: 'Pasta in Neapolitan Sauce', price: 7.20, img: 'https://images.unsplash.com/photo-1621996346565-e3dbc646d9a9?w=400&h=400&fit=crop', veg: true, airlines: ['BA', 'AF', 'LH', 'KL', 'AZ'] },
    { id: 7, name: 'Vegetable Daliya', price: 7.20, img: 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=400&h=400&fit=crop', veg: true, airlines: ['SG', '6E', 'AI'] },
    { id: 8, name: 'Samosa Chai Combo', price: 3.75, img: 'https://images.unsplash.com/photo-1601050690597-df0568f70950?w=400&h=400&fit=crop', veg: true, airlines: ['SG', '6E', 'AI', 'IX'] },
    { id: 9, name: 'Full English Breakfast', price: 9.50, img: 'https://images.unsplash.com/photo-1533089860892-a7c6f0a88666?w=400&h=400&fit=crop', veg: false, airlines: ['BA', 'VS', 'AF', 'EI'] },
    { id: 10, name: 'Turkish Delight & Coffee', price: 4.50, img: 'https://images.unsplash.com/photo-1579888944880-d98341245702?w=400&h=400&fit=crop', veg: true, airlines: ['TK', 'PC'] },
    { id: 11, name: 'Grilled Chicken & Mash', price: 11.50, img: 'https://images.unsplash.com/photo-1604908176997-125f25cc6f3d?w=400&h=400&fit=crop', veg: false, airlines: ['BA', 'VS', 'AA', 'DL', 'UA', 'AC', 'AF', 'LH'] },
    { id: 12, name: 'Mediterranean Salad', price: 6.50, img: 'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?w=400&h=400&fit=crop', veg: true, airlines: ['BA', 'AF', 'LH', 'IB', 'AA', 'UX', 'VY'] },
    { id: 13, name: 'Sushi Assortment', price: 14.00, img: 'https://images.unsplash.com/photo-1579871494447-9811cf80d66c?w=400&h=400&fit=crop', veg: false, airlines: ['NH', 'JL', 'SQ', 'CX', 'KE'] },
    { id: 14, name: 'Beef Bourguignon', price: 12.50, img: 'https://images.unsplash.com/photo-1600891964092-4316c288032e?w=400&h=400&fit=crop', veg: false, airlines: ['AF', 'LH', 'BA', 'LX', 'OS'] },
    { id: 15, name: 'Quinoa Bowl with Tofu', price: 8.50, img: 'https://images.unsplash.com/photo-1546069901-d5bfd2cbfb1f?w=400&h=400&fit=crop', veg: true, airlines: ['UA', 'DL', 'AA', 'AC', 'B6'] },
];

const COVERAGES = [
    { icon: '🧳', title: 'Lost Baggage', amount: 'Up to SAR 47,500' },
    { icon: '🚫', title: 'Trip Cancellation', amount: 'Up to SAR 42,800' },
    { icon: '⏰', title: 'Trip Delay', amount: 'Up to SAR 42,800' },
    { icon: '✈️', title: 'Carrier Failure', amount: 'Up to SAR 4,500' },
];

const BAGGAGE_OPTIONS = [
    { id: 'underseat', title: 'Under Seat Bag', dimensions: '40x20x25cm', desc: 'Fits under the seat.', price: 0, icon: '👜', tag: 'FREE' },
    { id: 'cabin', title: 'Large Cabin Bag', dimensions: '56x45x25cm', desc: 'Overhead locker guaranteed.', price: 30, icon: '🎒', tag: 'RECOMMENDED' },
    { id: 'hold-15', title: '15kg Hold Bag', dimensions: 'L+W+H = 275cm', desc: 'Drop off at bag drop.', price: 45, icon: '🧳', tag: '' },
    { id: 'hold-23', title: '23kg Hold Bag', dimensions: 'L+W+H = 275cm', desc: 'For heavier packing.', price: 55, icon: '📦', tag: '' }
];

export default function FlightAddonsPage() {
    const location = useLocation();
    const navigate = useNavigate();
    const { convertPrice } = useAppSettings();

    const { flight, returnFlight, isRoundTrip, isMulticity, allLegs, passenger, cancellationPlan } = location.state || {};
    const f = flight || { origin: 'DEL', destination: 'LHR', departureTime: '06:45', arrivalTime: '22:25', price: '326.90', currency: 'GBP', airlineCode: 'TK' };
    const pax = Array.isArray(passenger) ? passenger : [passenger || { title: 'Mr', firstName: 'John', lastName: 'Doe' }];
    const numPassengers = pax.length;
    const tripLegs = isMulticity && allLegs?.length > 0 ? allLegs : [f, returnFlight].filter(Boolean);

    const [activeTab, setActiveTab] = useState<'seat' | 'meal' | 'baggage' | 'insurance'>('seat');
    const [selectedSeats, setSelectedSeats] = useState<Record<number, Record<number, string>>>({});
    const [selectedMeals, setSelectedMeals] = useState<Record<number, Record<number, number[]>>>({});
    const [selectedBaggage, setSelectedBaggage] = useState<Record<number, Record<number, string>>>({});
    const [activeLegIdx, setActiveLegIdx] = useState(0);
    const [activePaxIdx, setActivePaxIdx] = useState(0);
    const [exitRowWarningSeat, setExitRowWarningSeat] = useState<string | null>(null);
    const [addInsurance, setAddInsurance] = useState(false);
    const [vegOnly, setVegOnly] = useState(false);
    const [isProcessing, setIsProcessing] = useState(false);

    const [seatLayouts] = useState(() => tripLegs.map((leg: any) => getAircraftLayout(leg?.airlineCode || '')));
    const [seatMaps] = useState(() => seatLayouts.map((layout: any) => generateSeats(layout.rows, layout.cols)));

    useEffect(() => { window.scrollTo(0, 0); }, []);

    // Price Calculations
    let basePrice = 0;
    if (isMulticity && allLegs?.length > 0) {
        basePrice = allLegs.reduce((sum: number, leg: any) => sum + (parseFloat(leg.price) || 0), 0) * numPassengers;
    } else {
        basePrice = (parseFloat(f.price) + (returnFlight ? parseFloat(returnFlight.price) : 0)) * numPassengers;
    }
    const cancFee = (cancellationPlan === 'free' ? 5.79 : cancellationPlan === 'flex' ? 8.79 : 0) * numPassengers;

    let seatPrice = 0;
    Object.entries(selectedSeats).forEach(([legId, paxSeats]) => {
        const map = seatMaps[parseInt(legId)];
        Object.values(paxSeats).forEach(seatKey => {
            if (map[seatKey] === 'exit') seatPrice += 35.00;
            else if (map[seatKey] === 'premium') seatPrice += 25.00;
            else if (map[seatKey] === 'mid') seatPrice += 12.00;
        });
    });

    let mealTotal = 0;
    Object.values(selectedMeals).forEach(legMeals => {
        Object.values(legMeals).forEach(paxMealIds => {
            paxMealIds.forEach(id => {
                mealTotal += MEALS.find(m => m.id === id)?.price || 0;
            });
        });
    });

    let baggageTotal = 0;
    Object.values(selectedBaggage).forEach(legBaggage => {
        Object.values(legBaggage).forEach(bagId => {
            const bag = BAGGAGE_OPTIONS.find(b => b.id === bagId);
            if (bag) baggageTotal += bag.price;
        });
    });

    const insurancePrice = addInsurance ? 14.90 * numPassengers : 0;
    const totalPrice = basePrice + cancFee + seatPrice + mealTotal + baggageTotal + insurancePrice;

    // Handlers
    const handleContinue = () => {
        setIsProcessing(true);
        setTimeout(() => {
            setIsProcessing(false);
            navigate('/payment', {
                state: {
                    flight: f, returnFlight, isRoundTrip, isMulticity, allLegs, passenger: pax, cancellationPlan,
                    addons: { selectedSeats, seatPrice, selectedMeals, mealTotal, selectedBaggage, baggageTotal, addInsurance, insurancePrice },
                },
            });
        }, 800);
    };

    const handleSeatClick = (key: string) => {
        const map = seatMaps[activeLegIdx];
        if (map[key] === 'exit' && (selectedSeats[activeLegIdx]?.[activePaxIdx] !== key)) {
            setExitRowWarningSeat(key);
            return;
        }
        confirmSeatSelection(key);
    };

    const confirmSeatSelection = (key: string) => {
        setExitRowWarningSeat(null);
        setSelectedSeats(prev => {
            const legSeats = prev[activeLegIdx] || {};
            const isAssigned = legSeats[activePaxIdx] === key;
            const updated = { ...legSeats };
            if (isAssigned) delete updated[activePaxIdx];
            else updated[activePaxIdx] = key;
            return { ...prev, [activeLegIdx]: updated };
        });
    };

    const toggleMeal = (id: number) => {
        setSelectedMeals(prev => {
            const legMeals = prev[activeLegIdx] || {};
            const paxMeals = legMeals[activePaxIdx] || [];
            const updated = paxMeals.includes(id) ? paxMeals.filter(x => x !== id) : [...paxMeals, id];
            return { ...prev, [activeLegIdx]: { ...legMeals, [activePaxIdx]: updated } };
        });
    };

    const handleBaggageClick = (bagId: string) => {
        setSelectedBaggage(prev => {
            const legBaggage = prev[activeLegIdx] || {};
            const updated = { ...legBaggage };
            if (updated[activePaxIdx] === bagId) delete updated[activePaxIdx];
            else updated[activePaxIdx] = bagId;
            return { ...prev, [activeLegIdx]: updated };
        });
    };

    const filteredMeals = MEALS.filter(m => vegOnly ? m.veg : true);

    return (
        <div className="min-h-screen bg-[#FAF7F0] pb-24 font-sans text-[#0F241D] relative overflow-x-hidden">
            <div className="relative z-50"><Navbar /></div>
            <div className="relative z-40"><CheckoutHeader currentStep={4} /></div>

            <main className="max-w-[1440px] mx-auto px-6 lg:px-12 py-10 relative z-10 pb-32">
                <div className="flex flex-col lg:flex-row gap-10 items-start">

                    {/* LEFT SIDEBAR */}
                    <div className="w-full lg:w-[360px] shrink-0 space-y-6 lg:sticky lg:top-40 lg:order-1 order-2">
                        <div className="bg-white border border-[#E6DEC8] shadow-sm rounded-3xl p-7">
                            <h3 className="text-[11px] font-extrabold text-[#9C721B] uppercase tracking-[0.18em] mb-7">Flight Summary</h3>
                            <div className="space-y-9">
                                {tripLegs.map((leg: any, idx: number) => (
                                    <div key={idx} className="relative pl-6 border-l-2 border-[#E6DEC8]">
                                        <div className="absolute -left-[5px] top-0 w-2 h-2 rounded-full bg-[#C4942E]" />
                                        <div className="absolute -left-[5px] bottom-0 w-2 h-2 rounded-full bg-[#0B4232]" />
                                        <div className="flex items-center gap-3 mb-4">
                                            <div className="w-7 h-7 rounded-lg bg-white border border-[#E6DEC8] p-0.5 flex items-center justify-center shrink-0">
                                                <img src={`https://images.kiwi.com/airlines/64/${leg.airlineCode}.png`} alt="" className="w-full h-full object-contain" />
                                            </div>
                                            <div className="text-[10px] font-extrabold text-[#0B4232] uppercase tracking-wider">Flight {idx + 1}</div>
                                        </div>
                                        <div className="flex items-center justify-between">
                                            <div className="text-left">
                                                <div className="font-display text-xl font-bold text-[#0F241D]">{leg.departureTime}</div>
                                                <div className="text-[10px] font-bold text-[#9C721B] uppercase tracking-wider mt-0.5">{leg.origin}</div>
                                            </div>
                                            <div className="w-12 h-px bg-[#D9CEB4] relative mx-2"><div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-[10px] text-[#0B4232] bg-white px-1">✈</div></div>
                                            <div className="text-right">
                                                <div className="font-display text-xl font-bold text-[#0F241D]">{leg.arrivalTime}</div>
                                                <div className="text-[10px] font-bold text-[#9C721B] uppercase tracking-wider mt-0.5">{leg.destination}</div>
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>

                        {/* Fare Total */}
                        <div className="bg-white border border-[#E6DEC8] shadow-md rounded-3xl p-8 relative overflow-hidden">
                            <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-[#0B4232] via-[#C4942E] to-[#0B4232]" />
                            <div className="relative z-10">
                                <h3 className="text-[11px] font-extrabold text-[#9C721B] uppercase tracking-[0.18em] mb-7">Total Breakdown</h3>
                                <div className="space-y-4 mb-8">
                                    <div className="flex justify-between items-center text-[#4F635B] text-xs font-bold">
                                        <span>Flights ({numPassengers})</span>
                                        <span className="text-[#0F241D] font-extrabold">{convertPrice(basePrice.toFixed(2), f.currency)}</span>
                                    </div>
                                    {totalPrice > basePrice && (
                                        <div className="pt-4 border-t border-[#EFE9DB] space-y-3 text-xs font-bold">
                                            {seatPrice > 0 && <div className="flex justify-between"><span className="text-[#5B6E66]">Seats</span><span className="text-[#0B4232]">{convertPrice(seatPrice.toFixed(2), f.currency)}</span></div>}
                                            {mealTotal > 0 && <div className="flex justify-between"><span className="text-[#5B6E66]">Meals</span><span className="text-[#0B4232]">{convertPrice(mealTotal.toFixed(2), f.currency)}</span></div>}
                                            {baggageTotal > 0 && <div className="flex justify-between"><span className="text-[#5B6E66]">Baggage</span><span className="text-[#0B4232]">{convertPrice(baggageTotal.toFixed(2), f.currency)}</span></div>}
                                            {insurancePrice > 0 && <div className="flex justify-between"><span className="text-[#5B6E66]">Protection</span><span className="text-[#0B4232]">{convertPrice(insurancePrice.toFixed(2), f.currency)}</span></div>}
                                        </div>
                                    )}
                                </div>
                                <div className="pt-6 border-t border-[#E6DEC8] flex items-end justify-between">
                                    <div>
                                        <span className="text-[10px] font-bold text-[#5B6E66] uppercase tracking-wider block mb-1">Total Due</span>
                                        <span className="font-display text-4xl font-bold text-[#0B4232] tracking-tight">{convertPrice(totalPrice.toFixed(2), f.currency)}</span>
                                    </div>
                                    <button onClick={handleContinue} disabled={isProcessing} className="bg-[#0B4232] hover:bg-[#083326] text-white w-14 h-14 rounded-2xl flex items-center justify-center shadow-lg hover:scale-105 active:scale-95 transition-all">
                                        {isProcessing ? <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M14 5l7 7-7 7" /></svg>}
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* RIGHT CONTENT */}
                    <div className="flex-1 min-w-0 lg:order-2 order-1 w-full">
                        <div className="bg-white border border-[#E6DEC8] shadow-sm rounded-3xl p-2 mb-8 flex gap-1.5">
                            {(['seat', 'meal', 'baggage', 'insurance'] as const).map(tab => (
                                <button key={tab} onClick={() => setActiveTab(tab)} className={`flex-1 py-3.5 rounded-2xl text-xs font-bold uppercase tracking-wider transition-all duration-300 relative ${activeTab === tab ? 'bg-[#0B4232] text-white shadow-sm' : 'text-[#4F635B] hover:text-[#0F241D]'}`}>
                                    {tab}
                                </button>
                            ))}
                        </div>

                        <div className="bg-white border border-[#E6DEC8] shadow-sm rounded-3xl p-6 sm:p-10 min-h-[760px] relative overflow-hidden">
                            {/* SEAT TAB */}
                            {activeTab === 'seat' && (
                                <div className="animate-in fade-in duration-500 flex flex-col xl:flex-row gap-12">
                                    <div className="w-full xl:w-72 shrink-0 space-y-8">
                                        {tripLegs.length > 1 && (
                                            <div>
                                                <h4 className="text-[11px] font-extrabold text-[#9C721B] uppercase tracking-wider mb-4">Select Flight</h4>
                                                <div className="space-y-2">
                                                    {tripLegs.map((leg: any, i: number) => (
                                                        <button key={i} onClick={() => setActiveLegIdx(i)} className={`w-full p-4 rounded-2xl border transition-all text-left text-xs font-bold uppercase tracking-wider ${activeLegIdx === i ? 'bg-[#0B4232] border-[#0B4232] text-white' : 'bg-[#FAF7F0] border-[#E6DEC8] text-[#4F635B] hover:border-[#C4942E]'}`}>
                                                            {leg.origin} → {leg.destination}
                                                        </button>
                                                    ))}
                                                </div>
                                            </div>
                                        )}
                                        <div>
                                            <h4 className="text-[11px] font-extrabold text-[#9C721B] uppercase tracking-wider mb-4">Passenger</h4>
                                            <div className="space-y-3">
                                                {pax.map((p: any, i: number) => (
                                                    <button key={i} onClick={() => setActivePaxIdx(i)} className={`w-full flex items-center justify-between p-4 rounded-2xl border transition-all ${activePaxIdx === i ? 'bg-[#FAF7F0] border-[#0B4232] shadow-sm' : 'bg-white border-[#E6DEC8] hover:border-[#C4942E]'}`}>
                                                        <div className="flex items-center gap-3">
                                                            <div className={`w-8 h-8 rounded-xl flex items-center justify-center text-xs font-black ${activePaxIdx === i ? 'bg-[#0B4232] text-white' : 'bg-[#FAF7F0] text-[#0B4232] border border-[#E6DEC8]'}`}>{p.firstName?.[0] || 'P'}</div>
                                                            <div className="text-left text-xs font-bold text-[#0F241D] uppercase tracking-tight">{p.firstName || `Passenger ${i + 1}`}</div>
                                                        </div>
                                                        {selectedSeats[activeLegIdx]?.[i] && <div className="bg-[#0B4232] text-white text-[10px] font-black px-2.5 py-1 rounded-lg">{selectedSeats[activeLegIdx]?.[i]}</div>}
                                                    </button>
                                                ))}
                                            </div>
                                        </div>
                                        <div className="bg-[#FAF7F0] rounded-3xl p-6 border border-[#E6DEC8] space-y-4">
                                            <div className="flex items-center gap-3"><div className="w-4 h-4 rounded-md bg-white border border-emerald-500" /><span className="text-xs font-bold text-[#4F635B]">Standard</span></div>
                                            <div className="flex items-center gap-3"><div className="w-4 h-4 rounded-md bg-[#FAF2DE] border border-[#C4942E]" /><span className="text-xs font-bold text-[#8F6514]">Preferred Front Cabin</span></div>
                                            <div className="flex items-center gap-3"><div className="w-4 h-4 rounded-md bg-rose-50 border border-rose-400" /><span className="text-xs font-bold text-rose-700">Extra Legroom</span></div>
                                        </div>
                                    </div>

                                    <div className="flex-1 flex flex-col items-center">
                                        <div className="w-full max-w-[440px] bg-[#FAF7F0] rounded-t-[200px] rounded-b-[60px] border-x-[8px] border-t-[8px] border-[#E6DEC8] shadow-inner relative pt-40 pb-20 px-8">
                                            <div className="absolute top-16 left-1/2 -translate-x-1/2 flex flex-col items-center w-full">
                                                <div className="text-[9px] font-extrabold text-[#5B6E66] uppercase tracking-[0.35em] mb-3">Forward Cabin</div>
                                                <div className="bg-white border border-[#E6DEC8] text-[#0B4232] text-[10px] font-extrabold px-4 py-1.5 rounded-full uppercase tracking-wider shadow-sm">Boeing 787-9 Dreamliner</div>
                                            </div>
                                            <div className="grid gap-3 mb-8" style={{ gridTemplateColumns: `repeat(${seatLayouts[activeLegIdx].cols.length}, minmax(0, 1fr))` }}>
                                                {seatLayouts[activeLegIdx].cols.map((col, i) => <div key={i} className="text-center text-[10px] font-black text-[#9C721B] uppercase">{col}</div>)}
                                            </div>
                                            <div className="space-y-4">
                                                {Array.from({ length: 15 }, (_, r) => (
                                                    <div key={r} className="grid gap-3 h-8 items-center" style={{ gridTemplateColumns: `repeat(${seatLayouts[activeLegIdx].cols.length}, minmax(0, 1fr))` }}>
                                                        {seatLayouts[activeLegIdx].cols.map((col, ci) => {
                                                            if (!col) return <div key={ci} className="text-center text-[9px] font-bold text-[#6E7F78]">{r + 1}</div>;
                                                            const key = `${col}${r + 1}`;
                                                            const status = seatMaps[activeLegIdx][key] || 'free';
                                                            const isAssigned = Object.values(selectedSeats[activeLegIdx] || {}).includes(key);
                                                            const isMe = selectedSeats[activeLegIdx]?.[activePaxIdx] === key;

                                                            let bg = 'bg-white border-emerald-400 text-[#0F241D] hover:border-[#0B4232]';
                                                            if (status === 'taken') bg = 'bg-slate-200 border-slate-300 opacity-40 cursor-not-allowed';
                                                            else if (status === 'premium') bg = 'bg-[#FAF2DE] border-[#C4942E] hover:bg-[#F3E5AB]';
                                                            else if (status === 'exit') bg = 'bg-rose-50 border-rose-300 hover:bg-rose-100';
                                                            if (isMe) bg = 'bg-[#0B4232] border-[#0B4232] text-white scale-110 shadow-md z-10';
                                                            else if (isAssigned) bg = 'bg-emerald-100 border-emerald-500 text-emerald-900';

                                                            return <button key={key} disabled={status === 'taken'} onClick={() => handleSeatClick(key)} className={`w-full aspect-square rounded-lg border flex items-center justify-center text-[10px] font-black transition-all ${bg}`}>{isMe ? '✓' : ''}</button>;
                                                        })}
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            )}

                            {/* MEAL TAB */}
                            {activeTab === 'meal' && (
                                <div className="animate-in fade-in slide-in-from-right-4 duration-500">
                                    <div className="flex flex-wrap items-center justify-between gap-4 mb-10">
                                        <h3 className="font-display text-3xl font-bold text-[#0F241D]">In-Flight Meals</h3>
                                        <button onClick={() => setVegOnly(!vegOnly)} className={`px-6 py-2.5 rounded-2xl text-xs font-bold uppercase tracking-wider border transition-all ${vegOnly ? 'bg-[#0B4232] border-[#0B4232] text-white' : 'bg-[#FAF7F0] border-[#E6DEC8] text-[#4F635B]'}`}>{vegOnly ? 'Vegetarian ✓' : 'Vegetarian Only'}</button>
                                    </div>
                                    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6">
                                        {filteredMeals.map(meal => {
                                            const isSelected = (selectedMeals[activeLegIdx]?.[activePaxIdx] || []).includes(meal.id);
                                            return (
                                                <div key={meal.id} onClick={() => toggleMeal(meal.id)} className={`group relative bg-[#FAF7F0] rounded-3xl border transition-all duration-300 cursor-pointer overflow-hidden flex flex-col ${isSelected ? 'border-[#0B4232] ring-2 ring-[#C4942E]/40 shadow-lg scale-[1.01]' : 'border-[#E6DEC8] hover:border-[#C4942E]'}`}>
                                                    <div className="h-48 overflow-hidden relative">
                                                        <img src={meal.img} alt={meal.name} className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105" />
                                                        <div className="absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-transparent" />
                                                        {isSelected && <div className="absolute top-3 right-3 bg-[#0B4232] text-white w-9 h-9 rounded-xl flex items-center justify-center font-black shadow-lg">✓</div>}
                                                    </div>
                                                    <div className="p-6 flex-1 flex flex-col justify-between bg-white">
                                                        <h4 className="font-display text-xl font-bold text-[#0F241D] leading-snug mb-5 line-clamp-2">{meal.name}</h4>
                                                        <div className="flex items-center justify-between">
                                                            <div className="flex flex-col"><span className="text-[10px] font-bold text-[#5B6E66] uppercase tracking-wider mb-0.5">Meal Add-on</span><span className="font-display text-2xl font-bold text-[#0B4232]">{convertPrice(meal.price.toFixed(2), f.currency)}</span></div>
                                                            <div className={`w-10 h-10 rounded-xl flex items-center justify-center font-black transition-all ${isSelected ? 'bg-[#0B4232] text-white' : 'bg-[#FAF7F0] border border-[#E6DEC8] text-[#0B4232]'}`}>{isSelected ? '✓' : '+'}</div>
                                                        </div>
                                                    </div>
                                                </div>
                                            );
                                        })}
                                    </div>
                                </div>
                            )}

                            {/* BAGGAGE TAB */}
                            {activeTab === 'baggage' && (
                                <div className="animate-in fade-in slide-in-from-bottom-4 duration-500 max-w-5xl mx-auto">
                                    <h3 className="font-display text-3xl font-bold text-[#0F241D] mb-10 text-center">Checked Baggage Options</h3>
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                        {BAGGAGE_OPTIONS.map(bag => {
                                            const isSelected = selectedBaggage[activeLegIdx]?.[activePaxIdx] === bag.id;
                                            return (
                                                <div key={bag.id} onClick={() => handleBaggageClick(bag.id)} className={`relative p-7 rounded-3xl border transition-all duration-300 cursor-pointer group ${isSelected ? 'bg-[#EDF5F2] border-[#0B4232] shadow-md' : 'bg-[#FAF7F0] border-[#E6DEC8] hover:border-[#C4942E]'}`}>
                                                    {bag.tag && <div className={`absolute -top-3 left-7 px-4 py-1 rounded-full text-[9px] font-black uppercase tracking-wider ${bag.tag === 'FREE' ? 'bg-emerald-700 text-white' : 'bg-[#C4942E] text-white shadow-sm'}`}>{bag.tag}</div>}
                                                    <div className="flex items-start gap-6">
                                                        <div className={`text-3xl w-16 h-16 rounded-2xl flex items-center justify-center transition-all ${isSelected ? 'bg-[#0B4232] text-white' : 'bg-white border border-[#E6DEC8] text-[#0B4232]'}`}>{bag.icon}</div>
                                                        <div className="flex-1">
                                                            <div className="flex justify-between items-start mb-1"><h4 className="font-display text-xl font-bold text-[#0F241D]">{bag.title}</h4><div className="text-sm font-black text-[#0B4232]">{bag.price === 0 ? 'FREE' : convertPrice(bag.price.toFixed(2), f.currency)}</div></div>
                                                            <div className="text-[10px] font-bold uppercase tracking-wider text-[#9C721B] mb-2">{bag.dimensions}</div>
                                                            <p className="text-xs text-[#4F635B] leading-relaxed">{bag.desc}</p>
                                                        </div>
                                                    </div>
                                                </div>
                                            );
                                        })}
                                    </div>
                                </div>
                            )}

                            {/* INSURANCE TAB */}
                            {activeTab === 'insurance' && (
                                <div className="animate-in fade-in zoom-in-95 duration-500 max-w-5xl mx-auto">
                                    <div className="bg-[#FAF7F0] rounded-3xl p-10 text-[#0F241D] relative overflow-hidden border border-[#E6DEC8]">
                                        <div className="relative z-10 flex flex-col md:flex-row items-center gap-10">
                                            <div className="flex-1 text-center md:text-left">
                                                <h3 className="font-display text-4xl font-bold text-[#0F241D] mb-3 leading-tight">Travel Protection</h3>
                                                <p className="text-[#4F635B] text-xs uppercase tracking-wider font-bold mb-8">Comprehensive coverage across every flight leg</p>
                                                <div className="grid grid-cols-2 gap-4">
                                                    {COVERAGES.map((c, i) => (
                                                        <div key={i} className="bg-white p-4 rounded-2xl border border-[#E6DEC8] text-left">
                                                            <div className="text-2xl mb-2">{c.icon}</div>
                                                            <div className="text-[10px] font-extrabold text-[#9C721B] uppercase tracking-wider mb-1">{c.title}</div>
                                                            <div className="text-xs font-bold text-[#0F241D]">{c.amount}</div>
                                                        </div>
                                                    ))}
                                                </div>
                                            </div>
                                            <div className="w-full md:w-[300px] bg-white rounded-3xl border border-[#E6DEC8] shadow-sm p-8 flex flex-col items-center">
                                                <div className="text-[10px] font-extrabold text-[#5B6E66] uppercase tracking-wider mb-2">Total Protection Cost</div>
                                                <div className="font-display text-4xl font-bold text-[#0B4232] mb-8">{convertPrice((14.90 * numPassengers).toFixed(2), f.currency)}</div>
                                                <button onClick={() => setAddInsurance(!addInsurance)} className={`w-full py-4 rounded-2xl text-xs font-bold uppercase tracking-wider transition-all ${addInsurance ? 'bg-emerald-700 text-white shadow-md' : 'bg-[#0B4232] text-white hover:bg-[#083326]'}`}>{addInsurance ? 'PROTECTION ADDED ✓' : 'ADD PROTECTION'}</button>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </main>

            {/* EXIT ROW MODAL */}
            {exitRowWarningSeat && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-black/50 backdrop-blur-sm animate-in fade-in">
                    <div className="bg-white border border-[#E6DEC8] rounded-3xl p-10 max-w-lg w-full shadow-2xl text-center">
                        <div className="w-16 h-16 bg-rose-50 border border-rose-200 rounded-2xl flex items-center justify-center text-3xl mx-auto mb-6 text-rose-600">⚠️</div>
                        <h3 className="font-display text-2xl font-bold text-[#0F241D] mb-4">Exit Row Safety Confirmation</h3>
                        <p className="text-[#4F635B] text-xs leading-relaxed mb-8">Confirm the seated passenger is at least 15 years old, able-bodied, and willing to assist crew in an emergency.</p>
                        <div className="flex gap-4">
                            <button onClick={() => setExitRowWarningSeat(null)} className="flex-1 py-3.5 text-xs font-bold uppercase tracking-wider text-[#4F635B] border border-[#E6DEC8] rounded-xl">Cancel</button>
                            <button onClick={() => confirmSeatSelection(exitRowWarningSeat)} className="flex-1 py-3.5 bg-[#0B4232] text-white rounded-xl text-xs font-bold uppercase tracking-wider shadow-md">I Confirm</button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
