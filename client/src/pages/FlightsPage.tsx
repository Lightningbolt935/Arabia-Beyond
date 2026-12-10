import React, { useState, useEffect, useRef } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { searchFlights } from '../services/api';
import { useAppSettings, CURRENCIES, LANGUAGES } from '../context/AppSettings';
import { useAuth } from '../context/AuthContext';
import HorizontalFlightSearch from '../components/HorizontalFlightSearch';
import DateCarousel from '../components/DateCarousel';
import FlightFiltersDropdowns from '../components/FlightFiltersDropdowns';
import Navbar from '../components/Navbar';

type SortMode = 'price' | 'fastest' | 'departure' | 'smart';

interface FlightResult {
    id?: string;
    source?: string;
    isFallback?: boolean;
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
    cabin?: string;
    seatsAvailable?: number;
    baggage?: string;
    fareBasis?: string;
    priceBreakdown?: {
        basePrice?: string;
        taxes?: string;
        taxItems?: { category: string; amount: string }[];
    };
    fareRules?: {
        refundable?: boolean;
        changePenalty?: string;
        cancelPenalty?: string;
        latestTicketingTime?: string;
    };
    commissionBreakdown?: {
        basePrice?: number;
        totalMarkup?: number;
        serviceFee?: number;
    };
    segments: any[];
}

/** Format a carrier + raw flight number cleanly without repeating the carrier code. */
function formatFlightCode(airlineCode: string, rawNumber?: string): string {
    const first = (rawNumber || '').split(',')[0].trim();
    if (!first) return airlineCode;
    return /^[A-Za-z]{2}/.test(first) ? first : `${airlineCode} ${first}`;
}

function airlineColor(code: string): string {
    const colors: Record<string, string> = {
        'SV': '#064E3B', 'XY': '#047857', 'F3': '#065F46', 'RX': '#022C22',
        'TP': '#00563F', 'B6': '#003876', 'AA': '#C8102E', 'BA': '#2E5090',
        'DL': '#C01933', 'UA': '#0032A5', 'AF': '#002157', 'LH': '#05164D',
        'EI': '#006850', 'IB': '#D52B2B', 'VS': '#E41C23', 'EK': '#C8102E',
        'QR': '#5C0632', 'TK': '#CE1126', 'AC': '#F01428', 'AZ': '#0B522B',
        '6E': '#001B94', 'AI': '#E31837', 'UK': '#5A2E8A', 'SG': '#EB1B23',
    };
    return colors[code] || '#064E3B';
}

const COMMON_AIRLINES: Record<string, string> = {
    'SV': 'Saudia', 'XY': 'flynas', 'F3': 'flyadeal', 'RX': 'Riyadh Air',
    '6E': 'IndiGo', 'AI': 'Air India', 'UK': 'Vistara', 'SG': 'SpiceJet',
    'I5': 'AirAsia India', 'G8': 'Go First', 'QP': 'Akasa Air', 'IX': 'Air India Express',
    'AA': 'American Airlines', 'DL': 'Delta Air Lines', 'UA': 'United Airlines',
    'BA': 'British Airways', 'LH': 'Lufthansa', 'AF': 'Air France', 'EK': 'Emirates',
    'QR': 'Qatar Airways', 'EY': 'Etihad Airways', 'SQ': 'Singapore Airlines',
    'CX': 'Cathay Pacific', 'AC': 'Air Canada', 'QF': 'Qantas', 'VS': 'Virgin Atlantic',
    'TK': 'Turkish Airlines', 'JL': 'Japan Airlines', 'NH': 'ANA', 'NZ': 'Air New Zealand',
    'KL': 'KLM', 'SU': 'Aeroflot', 'IB': 'Iberia', 'AZ': 'Alitalia',
    'FR': 'Ryanair', 'U2': 'easyJet', 'W6': 'Wizz Air', 'VY': 'Vueling', 'DY': 'Norwegian',
    'TP': 'TAP Air Portugal', 'AY': 'Finnair', 'LX': 'Swiss', 'OS': 'Austrian Airlines',
    'B6': 'JetBlue', 'EI': 'Aer Lingus',
};

/* ─── Sort helper ─── */
function sortFlights(results: FlightResult[], mode: SortMode): FlightResult[] {
    const s = [...results];
    switch (mode) {
        case 'price': return s.sort((a, b) => parseFloat(a.price) - parseFloat(b.price));
        case 'fastest': return s.sort((a, b) => (a.durationMinutes || 0) - (b.durationMinutes || 0));
        case 'departure': return s.sort((a, b) => (a.departureTime || '').localeCompare(b.departureTime || ''));
        case 'smart':
        default:
            return s.sort((a, b) => {
                const sa = parseFloat(a.price) * 0.6 + (a.durationMinutes || 0) * 0.4;
                const sb = parseFloat(b.price) * 0.6 + (b.durationMinutes || 0) * 0.4;
                return sa - sb;
            });
    }
}

/* ─── Editorial Flight Card ─── */
function FlightCard({
    flight, isCheapest, isFastest, isSelected, onSelect, convertPrice, isExpanded, onToggleExpand
}: {
    flight: FlightResult; isCheapest: boolean; isFastest: boolean;
    isSelected: boolean; onSelect: () => void; convertPrice: (p: string, c: string) => string;
    isExpanded?: boolean; onToggleExpand?: () => void;
}) {
    const [activeTab, setActiveTab] = useState('FLIGHT INFO');
    const seatsLeft = flight.seatsAvailable;
    const showScarcity = typeof seatsLeft === 'number' && seatsLeft > 0 && seatsLeft <= 7;

    return (
        <div className={`flex flex-col w-full group mb-6 transition-all duration-500 rounded-[32px] editorial-card ${isExpanded ? 'border-[#D4AF37]/60 shadow-[0_30px_80px_rgba(0,0,0,0.65)]' : 'hover:border-[#D4AF37]/50'} ${isSelected ? 'ring-2 ring-[#D4AF37] border-[#D4AF37]' : ''}`}>
            <div
                onClick={() => { if (onToggleExpand) onToggleExpand(); }}
                className="w-full transition-all duration-500 relative cursor-pointer"
            >
                {/* Status Badges */}
                <div className="absolute -top-3 left-8 flex gap-2 z-10">
                    {isCheapest && (
                        <div className="px-4 py-1 rounded-full bg-[#021A14] text-[#D4AF37] border border-[#D4AF37]/60 text-[10px] font-black uppercase tracking-widest shadow-lg">
                            ✦ Lowest Fare
                        </div>
                    )}
                    {isFastest && !isCheapest && (
                        <div className="px-4 py-1 rounded-full bg-[#D4AF37] text-[#021A14] text-[10px] font-black uppercase tracking-widest shadow-lg shadow-[#D4AF37]/25">
                            Fastest Route
                        </div>
                    )}
                    {showScarcity && (
                        <div className="px-4 py-1 rounded-full bg-rose-600 text-white text-[10px] font-black uppercase tracking-widest shadow-lg animate-pulse">
                            {seatsLeft} Seats Left
                        </div>
                    )}
                </div>

                <div className="p-6 md:p-8 flex flex-col md:flex-row items-center gap-8 md:gap-0">
                    {/* Airline & Info */}
                    <div className="flex items-center gap-5 w-full md:w-[210px] shrink-0 border-b md:border-b-0 md:border-r border-[#D4AF37]/15 pb-6 md:pb-0 md:pr-4">
                        <div className="w-14 h-14 rounded-2xl bg-white p-2 flex items-center justify-center border border-[#D4AF37]/30 shadow-md shrink-0">
                            <img
                                src={`https://images.kiwi.com/airlines/64/${flight.airlineCode}.png`}
                                alt={flight.airlineCode}
                                className="w-full h-full object-contain"
                                onError={(e) => {
                                    const t = e.target as HTMLImageElement;
                                    t.src = 'https://via.placeholder.com/64?text=' + flight.airlineCode;
                                }}
                            />
                        </div>
                        <div className="flex flex-col min-w-0">
                            <span className="text-sm font-bold text-[#FBF8F1] leading-tight truncate">
                                {COMMON_AIRLINES[flight.airlineCode] || flight.airline || flight.airlineCode}
                            </span>
                            <span className="text-[10px] font-bold text-[#D4AF37] uppercase tracking-widest mt-1">
                                {formatFlightCode(flight.airlineCode, flight.flightNumbers)}
                            </span>
                        </div>
                    </div>

                    {/* Flight Path */}
                    <div className="flex-1 w-full md:px-10">
                        <div className="flex items-center justify-between">
                            {/* Dep */}
                            <div className="flex flex-col items-start">
                                <span className="font-serif text-3xl md:text-4xl font-bold text-[#FBF8F1] tracking-tight">
                                    {flight.departureTime}
                                </span>
                                <span className="text-xs font-black text-[#D4AF37] uppercase tracking-[0.2em] mt-1">
                                    {flight.origin}
                                </span>
                            </div>

                            {/* Center Path */}
                            <div className="flex-1 mx-4 flex flex-col items-center">
                                <span className="text-[10px] font-bold text-[#C7D6CF] uppercase tracking-[0.2em] mb-3">
                                    {flight.duration}
                                </span>
                                <div className="w-full h-[2px] bg-[#D4AF37]/25 relative rounded-full">
                                    <div className="absolute top-1/2 left-0 -translate-y-1/2 w-2.5 h-2.5 rounded-full border-2 border-[#D4AF37] bg-[#021A14]" />
                                    <div className="absolute top-1/2 right-0 -translate-y-1/2 w-2.5 h-2.5 rounded-full bg-[#D4AF37]" />
                                    {flight.stops > 0 && (
                                        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 flex gap-1">
                                            {Array.from({ length: flight.stops }).map((_, i) => (
                                                <div key={i} className="w-2.5 h-2.5 rounded-full bg-[#F3E5AB] border-2 border-[#021A14]" />
                                            ))}
                                        </div>
                                    )}
                                </div>
                                <span className={`text-[10px] font-black uppercase tracking-widest mt-3 ${flight.stops === 0 ? 'text-emerald-400' : 'text-[#F3E5AB]'}`}>
                                    {flight.stops === 0 ? 'Direct' : `${flight.stops} Stop${flight.stops > 1 ? 's' : ''}`}
                                </span>
                            </div>

                            {/* Arr */}
                            <div className="flex flex-col items-end">
                                <span className="font-serif text-3xl md:text-4xl font-bold text-[#FBF8F1] tracking-tight">
                                    {flight.arrivalTime}
                                </span>
                                <span className="text-xs font-black text-[#D4AF37] uppercase tracking-[0.2em] mt-1 text-right">
                                    {flight.destination}
                                    {flight.arrivalDate !== flight.departureDate && <sup className="text-[10px] text-rose-400 ml-1 font-black">+1</sup>}
                                </span>
                            </div>
                        </div>
                    </div>

                    {/* Price & Action */}
                    <div className="w-full md:w-[190px] shrink-0 border-t md:border-t-0 md:border-l border-[#D4AF37]/15 pt-6 md:pt-0 md:pl-8 flex md:flex-col items-center justify-between md:justify-center text-right">
                        <div className="flex flex-col items-start md:items-end mb-0 md:mb-4">
                            <span className="font-serif text-3xl font-bold text-[#F3E5AB] tracking-tight leading-none">
                                {convertPrice(flight.price, flight.currency)}
                            </span>
                            <span className="text-[10px] font-bold text-[#C7D6CF]/70 uppercase tracking-widest mt-1.5">
                                Per Adult
                            </span>
                        </div>
                        <button
                            onClick={(e) => { e.stopPropagation(); onSelect(); }}
                            className={`font-black text-xs uppercase tracking-[0.2em] px-8 py-3.5 rounded-2xl transition-all hover:-translate-y-0.5 active:scale-95 ${
                                isSelected
                                    ? 'bg-emerald-400 text-[#021A14] shadow-lg'
                                    : 'bg-[#D4AF37] hover:bg-[#c49b2a] text-[#021A14] shadow-xl shadow-[#D4AF37]/20'
                            }`}
                        >
                            {isSelected ? 'Selected ✓' : 'Select'}
                        </button>
                    </div>
                </div>

                {/* Amenities Bar */}
                <div className="px-8 py-3.5 bg-[#021A14]/60 border-t border-[#D4AF37]/15 flex items-center justify-between rounded-b-[32px]">
                    <div className="flex flex-wrap gap-4">
                        <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#C7D6CF]">
                            <span>🎒</span> {flight.baggage ? `Check-in: ${flight.baggage}` : 'Cabin Bag Included'}
                        </div>
                        <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#C7D6CF] uppercase">
                            <span>💺</span> {flight.cabin || 'Economy'}
                        </div>
                        {flight.isFallback && (
                            <span className="text-[9px] font-bold text-[#F3E5AB] bg-[#D4AF37]/15 px-2.5 py-0.5 rounded-full border border-[#D4AF37]/30 uppercase">
                                Estimated Schedule
                            </span>
                        )}
                    </div>
                    <button
                        onClick={(e) => { e.stopPropagation(); if (onToggleExpand) onToggleExpand(); }}
                        className="text-[10px] font-black text-[#D4AF37] uppercase tracking-widest hover:text-[#F3E5AB]"
                    >
                        {isExpanded ? 'Hide Details ▴' : 'Flight Details ➔'}
                    </button>
                </div>
            </div>

            {/* Expanded Info */}
            {isExpanded && (
                <div className="w-full bg-[#021A14]/90 border-t border-[#D4AF37]/20 rounded-b-[32px] animate-in slide-in-from-top-4 duration-500 overflow-hidden">
                    <div className="px-8 pt-8">
                        <div className="flex items-center gap-8 mb-8 border-b border-[#D4AF37]/15 overflow-x-auto no-scrollbar">
                            {['FLIGHT INFO', 'FARE SUMMARY', 'CANCELLATION', 'DATE CHANGE'].map(tab => (
                                <button
                                    key={tab}
                                    onClick={(e) => { e.stopPropagation(); setActiveTab(tab); }}
                                    className={`pb-4 text-[11px] font-black uppercase tracking-[0.2em] transition-all relative shrink-0 ${activeTab === tab ? 'text-[#D4AF37]' : 'text-[#C7D6CF]/60 hover:text-[#FBF8F1]'}`}
                                >
                                    {tab}
                                    {activeTab === tab && (
                                        <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#D4AF37] rounded-t-full" />
                                    )}
                                </button>
                            ))}
                        </div>

                        <div className="tab-content min-h-[200px] pb-10">
                            {activeTab === 'FLIGHT INFO' && flight.segments && (
                                <div className="space-y-8">
                                    {flight.segments.map((seg: any, si: number) => (
                                        <div key={si} className="relative">
                                            <div className="flex flex-col md:flex-row gap-6 md:gap-10">
                                                <div className="flex items-center gap-4 md:flex-col md:w-24 shrink-0">
                                                    <div className="w-12 h-12 rounded-2xl bg-white border border-[#D4AF37]/30 p-2 flex items-center justify-center shadow">
                                                        <img src={`https://images.kiwi.com/airlines/64/${seg.carrier}.png`} alt="" className="w-full h-full object-contain" />
                                                    </div>
                                                    <div className="flex flex-col md:items-center">
                                                        <span className="text-[10px] font-black text-[#FBF8F1] uppercase">{COMMON_AIRLINES[seg.carrier] || seg.carrier}</span>
                                                        <span className="text-[9px] font-bold text-[#D4AF37] uppercase tracking-widest">{seg.carrier} {seg.flightNumber}</span>
                                                        {seg.aircraft && <span className="text-[9px] font-bold text-[#C7D6CF]/60 uppercase">Equip: {seg.aircraft}</span>}
                                                    </div>
                                                </div>

                                                <div className="flex-1 grid grid-cols-1 md:grid-cols-3 gap-6 items-center">
                                                    <div className="flex flex-col">
                                                        <span className="font-serif text-2xl font-bold text-[#FBF8F1]">{seg.departureTime}</span>
                                                        {seg.departureDate && <span className="text-[10px] font-bold text-[#C7D6CF]/70">{seg.departureDate}</span>}
                                                        <span className="text-xs font-bold text-[#D4AF37] mt-1">{seg.origin}</span>
                                                        {seg.originTerminal && <span className="text-[10px] font-bold text-[#C7D6CF]/65 uppercase tracking-tight mt-0.5">Terminal {seg.originTerminal}</span>}
                                                    </div>

                                                    <div className="flex flex-col items-center">
                                                        <span className="text-[10px] font-black text-[#C7D6CF]/70 uppercase tracking-[0.2em] mb-2">{seg.duration}</span>
                                                        <div className="w-full h-px bg-[#D4AF37]/25 relative">
                                                            <div className="absolute top-1/2 left-0 -translate-y-1/2 w-1.5 h-1.5 rounded-full bg-[#D4AF37]/60" />
                                                            <div className="absolute top-1/2 right-0 -translate-y-1/2 w-1.5 h-1.5 rounded-full bg-[#D4AF37]" />
                                                        </div>
                                                        <span className="text-[9px] font-bold text-[#F3E5AB] uppercase tracking-widest mt-2">{seg.cabin || flight.cabin || 'Economy'}</span>
                                                    </div>

                                                    <div className="flex flex-col items-end text-right">
                                                        <span className="font-serif text-2xl font-bold text-[#FBF8F1]">{seg.arrivalTime}</span>
                                                        {seg.arrivalDate && <span className="text-[10px] font-bold text-[#C7D6CF]/70">{seg.arrivalDate}</span>}
                                                        <span className="text-xs font-bold text-[#D4AF37] mt-1">{seg.destination}</span>
                                                        {seg.destinationTerminal && <span className="text-[10px] font-bold text-[#C7D6CF]/65 uppercase tracking-tight mt-0.5">Terminal {seg.destinationTerminal}</span>}
                                                    </div>
                                                </div>
                                            </div>
                                            {si < flight.segments.length - 1 && (
                                                <div className="ml-0 md:ml-32 py-6 flex items-center gap-4">
                                                    <div className="h-px w-8 bg-[#D4AF37]/20" />
                                                    <div className="px-4 py-1.5 rounded-full bg-[#03281E] text-[10px] font-black text-[#F3E5AB] uppercase tracking-widest border border-[#D4AF37]/30 flex items-center gap-2">
                                                        <span>🕒 Layover: {flight.segments[si+1].layover || 'Connection'}</span>
                                                        <span className="text-[#D4AF37]">•</span>
                                                        <span>{seg.destination}</span>
                                                    </div>
                                                    <div className="h-px flex-1 bg-[#D4AF37]/20" />
                                                </div>
                                            )}
                                        </div>
                                    ))}
                                </div>
                            )}

                            {activeTab === 'FARE SUMMARY' && (
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
                                    <div className="space-y-6">
                                        <h4 className="text-[11px] font-black text-[#D4AF37] uppercase tracking-[0.2em]">
                                            Fare Breakdown {flight.fareBasis ? `(${flight.fareBasis})` : ''}
                                        </h4>
                                        <div className="space-y-4">
                                            <div className="flex justify-between items-center py-2 border-b border-[#D4AF37]/10">
                                                <span className="text-xs font-bold text-[#C7D6CF] uppercase">Base Fare + GDS Total</span>
                                                <span className="text-sm font-black text-[#FBF8F1]">
                                                    {flight.commissionBreakdown?.basePrice !== undefined
                                                        ? convertPrice(flight.commissionBreakdown.basePrice.toString(), flight.currency)
                                                        : (flight.priceBreakdown?.basePrice || convertPrice((parseFloat(flight.price) * 0.85).toString(), flight.currency))}
                                                </span>
                                            </div>
                                            {flight.priceBreakdown?.taxes && (
                                                <div className="flex justify-between items-center py-2 border-b border-[#D4AF37]/10">
                                                    <span className="text-xs font-bold text-[#C7D6CF] uppercase">Included Airline Taxes</span>
                                                    <span className="text-sm font-black text-[#FBF8F1]">{flight.priceBreakdown.taxes}</span>
                                                </div>
                                            )}
                                            <div className="flex justify-between items-center py-2 border-b border-[#D4AF37]/10">
                                                <span className="text-xs font-bold text-[#C7D6CF] uppercase">Service &amp; Ticketing Fee</span>
                                                <span className="text-sm font-black text-[#FBF8F1]">
                                                    {flight.commissionBreakdown?.totalMarkup !== undefined
                                                        ? convertPrice(flight.commissionBreakdown.totalMarkup.toString(), flight.currency)
                                                        : convertPrice((parseFloat(flight.price) * 0.15).toString(), flight.currency)}
                                                </span>
                                            </div>
                                            <div className="flex justify-between items-center pt-4">
                                                <span className="text-sm font-black text-[#FBF8F1] uppercase">Total Amount</span>
                                                <span className="font-serif text-3xl font-bold text-[#D4AF37] tracking-tight">{convertPrice(flight.price, flight.currency)}</span>
                                            </div>
                                        </div>
                                    </div>
                                    <div className="bg-[#03281E] border border-[#D4AF37]/20 rounded-3xl p-6 flex flex-col justify-center space-y-3">
                                        <div className="flex items-center gap-4">
                                            <div className="w-11 h-11 rounded-2xl bg-[#D4AF37]/15 border border-[#D4AF37]/30 text-[#D4AF37] flex items-center justify-center text-xl">🛡️</div>
                                            <div>
                                                <h5 className="text-xs font-black text-[#FBF8F1] uppercase">
                                                    {flight.baggage ? `Baggage: ${flight.baggage}` : 'GDS Verified Fare'}
                                                </h5>
                                                <p className="text-[11px] font-medium text-[#C7D6CF]/75 leading-tight mt-1">
                                                    {flight.priceBreakdown?.basePrice ? `GDS Base: ${flight.priceBreakdown.basePrice}` : 'Live inventory fare with no hidden booking fees.'}
                                                </p>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            )}

                            {activeTab === 'CANCELLATION' && (
                                <div className="space-y-6">
                                    <div className="flex items-center justify-between">
                                        <h4 className="text-[11px] font-black text-[#D4AF37] uppercase tracking-[0.2em]">Cancellation Rules</h4>
                                        <span className={`px-3 py-1 rounded-full text-[9px] font-black uppercase tracking-widest border ${flight.fareRules?.refundable === false ? 'bg-rose-500/15 text-rose-300 border-rose-500/30' : 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'}`}>
                                            {flight.fareRules?.refundable === true ? 'Refundable (Subject to Airline Penalty)' : flight.fareRules?.refundable === false ? 'Non-Refundable' : 'Airline Fare Rules Apply'}
                                        </span>
                                    </div>
                                    <div className="overflow-hidden rounded-2xl border border-[#D4AF37]/20">
                                        <table className="w-full text-left">
                                            <thead className="bg-[#03281E]">
                                                <tr>
                                                    <th className="px-6 py-4 text-[10px] font-black text-[#D4AF37] uppercase tracking-widest">Rule Detail</th>
                                                    <th className="px-6 py-4 text-[10px] font-black text-[#D4AF37] uppercase tracking-widest text-right">Airline / GDS Policy</th>
                                                </tr>
                                            </thead>
                                            <tbody className="divide-y divide-[#D4AF37]/10">
                                                <tr>
                                                    <td className="px-6 py-4 text-xs font-bold text-[#C7D6CF]">Airline Cancellation Penalty</td>
                                                    <td className="px-6 py-4 text-xs font-black text-[#FBF8F1] text-right">
                                                        {flight.fareRules?.cancelPenalty || (flight.fareRules?.refundable === false ? 'Non-Refundable' : 'Per airline tariff')}
                                                    </td>
                                                </tr>
                                                {flight.fareRules?.latestTicketingTime && (
                                                    <tr>
                                                        <td className="px-6 py-4 text-xs font-bold text-[#C7D6CF]">Latest Ticketing Window</td>
                                                        <td className="px-6 py-4 text-xs font-bold text-[#F3E5AB] text-right">
                                                            {flight.fareRules.latestTicketingTime.split('T')[0]}
                                                        </td>
                                                    </tr>
                                                )}
                                            </tbody>
                                        </table>
                                    </div>
                                </div>
                            )}

                            {activeTab === 'DATE CHANGE' && (
                                <div className="space-y-6">
                                    <div className="flex items-center justify-between">
                                        <h4 className="text-[11px] font-black text-[#D4AF37] uppercase tracking-[0.2em]">Rescheduling Rules</h4>
                                        <span className="px-3 py-1 rounded-full bg-[#D4AF37]/15 text-[#F3E5AB] text-[9px] font-black uppercase tracking-widest border border-[#D4AF37]/30">
                                            {flight.fareRules?.changePenalty ? 'Changeable with Fee' : 'Per Airline Tariff'}
                                        </span>
                                    </div>
                                    <div className="overflow-hidden rounded-2xl border border-[#D4AF37]/20">
                                        <table className="w-full text-left">
                                            <thead className="bg-[#03281E]">
                                                <tr>
                                                    <th className="px-6 py-4 text-[10px] font-black text-[#D4AF37] uppercase tracking-widest">Condition</th>
                                                    <th className="px-6 py-4 text-[10px] font-black text-[#D4AF37] uppercase tracking-widest text-right">Fee Per Passenger</th>
                                                </tr>
                                            </thead>
                                            <tbody className="divide-y divide-[#D4AF37]/10">
                                                <tr>
                                                    <td className="px-6 py-4 text-xs font-bold text-[#C7D6CF]">Airline Date Change Fee</td>
                                                    <td className="px-6 py-4 text-xs font-black text-[#FBF8F1] text-right">
                                                        {flight.fareRules?.changePenalty ? `${flight.fareRules.changePenalty} + Fare Diff` : 'Check fare rules + Fare Diff'}
                                                    </td>
                                                </tr>
                                            </tbody>
                                        </table>
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

/* ─── Editorial Filter Component (Time, Duration, Price) ─── */
function AdvancedFilters({ 
    filterTime, setFilterTime, 
    filterDuration, setFilterDuration,
    filterPrice, setFilterPrice,
    maxPossiblePrice,
    convertPrice,
    currency
}: { 
    filterTime: string[]; setFilterTime: (t: string[]) => void;
    filterDuration: number; setFilterDuration: (d: number) => void;
    filterPrice: number; setFilterPrice: (p: number) => void;
    maxPossiblePrice: number;
    convertPrice: (p: string, c: string) => string;
    currency: string;
}) {
    const times = [
        { label: 'Morning', sub: '6am - 12pm', value: 'morning', icon: '🌅' },
        { label: 'Afternoon', sub: '12pm - 6pm', value: 'afternoon', icon: '☀️' },
        { label: 'Evening', sub: '6pm - 12am', value: 'evening', icon: '🌙' },
        { label: 'Night', sub: '12am - 6am', value: 'night', icon: '🌑' },
    ];

    return (
        <div className="space-y-8 pt-8 border-t border-[#D4AF37]/15">
            <div>
                <div className="flex items-center justify-between mb-4">
                    <h4 className="text-[10px] font-black text-[#D4AF37] uppercase tracking-[0.2em]">Max Price</h4>
                    <span className="text-xs font-black text-[#F3E5AB]">{convertPrice(filterPrice.toString(), currency)}</span>
                </div>
                <input 
                    type="range" min="0" max={maxPossiblePrice} step="10" 
                    value={filterPrice} 
                    onChange={(e) => setFilterPrice(parseInt(e.target.value))}
                    className="w-full h-1.5 bg-[#021A14] rounded-lg appearance-none cursor-pointer accent-[#D4AF37]"
                />
                <div className="flex justify-between mt-2 text-[9px] font-bold text-[#C7D6CF]/60 uppercase">
                    <span>{convertPrice('0', currency)}</span>
                    <span>{convertPrice(maxPossiblePrice.toString(), currency)}</span>
                </div>
            </div>

            <div>
                <h4 className="text-[10px] font-black text-[#D4AF37] uppercase tracking-[0.2em] mb-4">Departure Window</h4>
                <div className="grid grid-cols-2 gap-2">
                    {times.map(t => (
                        <button 
                            key={t.value}
                            onClick={() => setFilterTime(filterTime.includes(t.value) ? filterTime.filter(v => v !== t.value) : [...filterTime, t.value])}
                            className={`p-3 rounded-2xl border transition-all text-left group ${filterTime.includes(t.value) ? 'bg-[#D4AF37] border-[#D4AF37] text-[#021A14]' : 'bg-[#021A14]/70 border-[#D4AF37]/20 hover:border-[#D4AF37]/50 text-[#FBF8F1]'}`}
                        >
                            <div className="text-sm mb-1">{t.icon}</div>
                            <div className={`text-[10px] font-black uppercase tracking-tight ${filterTime.includes(t.value) ? 'text-[#021A14]' : 'text-[#FBF8F1]'}`}>{t.label}</div>
                            <div className={`text-[9px] font-bold ${filterTime.includes(t.value) ? 'text-[#021A14]/70' : 'text-[#C7D6CF]/60'}`}>{t.sub}</div>
                        </button>
                    ))}
                </div>
            </div>

            <div>
                <div className="flex items-center justify-between mb-4">
                    <h4 className="text-[10px] font-black text-[#D4AF37] uppercase tracking-[0.2em]">Max Duration</h4>
                    <span className="text-xs font-black text-[#F3E5AB]">{filterDuration}h</span>
                </div>
                <input 
                    type="range" min="2" max="48" step="1" 
                    value={filterDuration} 
                    onChange={(e) => setFilterDuration(parseInt(e.target.value))}
                    className="w-full h-1.5 bg-[#021A14] rounded-lg appearance-none cursor-pointer accent-[#D4AF37]"
                />
                <div className="flex justify-between mt-2 text-[9px] font-bold text-[#C7D6CF]/60 uppercase">
                    <span>2h</span>
                    <span>24h</span>
                    <span>48h</span>
                </div>
            </div>
        </div>
    );
}

/* ─── Editorial Sort Tab Bar ─── */
function SortTabs({ mode, setMode, cheapestPrice, fastestTime, convertPrice: cp, currency }: {
    mode: SortMode; setMode: (m: SortMode) => void;
    cheapestPrice?: string; fastestTime?: string;
    convertPrice?: (p: string, c: string) => string; currency?: string;
}) {
    const tabs: { key: SortMode; label: string; value?: string }[] = [
        { key: 'smart', label: 'Best', value: '' },
        { key: 'price', label: 'Cheapest', value: cheapestPrice && cp ? cp(cheapestPrice, currency || 'GBP') : '' },
        { key: 'fastest', label: 'Fastest', value: fastestTime || '' },
        { key: 'departure', label: 'Departure' },
    ];
    return (
        <div className="flex items-center gap-2 flex-wrap">
            {tabs.map(tab => (
                <button key={tab.key} onClick={() => setMode(tab.key)}
                    className={`px-5 py-2.5 text-[10px] font-black uppercase tracking-widest rounded-xl transition-all border ${mode === tab.key
                        ? 'bg-[#D4AF37] text-[#021A14] border-[#D4AF37] shadow-lg shadow-[#D4AF37]/20'
                        : 'bg-[#03281E] text-[#FBF8F1] border-[#D4AF37]/20 hover:border-[#D4AF37]/50'
                    }`}>
                    {tab.label}
                    {tab.value && <span className={`ml-2 text-[9px] ${mode === tab.key ? 'text-[#021A14]/80' : 'text-[#D4AF37]'}`}>{tab.value}</span>}
                </button>
            ))}
        </div>
    );
}

/* ═══════════════════════════════════════════════════════════ */
export default function FlightsPage() {
    const { t, convertPrice, language } = useAppSettings();
    const { isAuthenticated } = useAuth();
    const [searchParams] = useSearchParams();
    const navigate = useNavigate();
    const [showLoginGate, setShowLoginGate] = useState(false);
    const [pendingFlight, setPendingFlight] = useState<any>(null);

    const origin = searchParams.get('origin') || '';
    const destination = searchParams.get('destination') || '';
    const departDate = searchParams.get('depart') || '';
    const returnDate = searchParams.get('return') || '';
    const adults = searchParams.get('adults') || '1';
    const cabin = searchParams.get('cabin') || 'ECONOMY';
    const isRoundTrip = !!returnDate;

    // ── State ──
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    // One-way / outbound
    const [outboundAll, setOutboundAll] = useState<FlightResult[]>([]);
    const [outboundFiltered, setOutboundFiltered] = useState<FlightResult[]>([]);
    const [outboundSort, setOutboundSort] = useState<SortMode>('smart');

    // Return (roundtrip only)
    const [returnAll, setReturnAll] = useState<FlightResult[]>([]);
    const [returnFiltered, setReturnFiltered] = useState<FlightResult[]>([]);
    const [returnSort, setReturnSort] = useState<SortMode>('smart');

    // Selection (roundtrip)
    const [selectedOutbound, setSelectedOutbound] = useState<FlightResult | null>(null);
    const [selectedReturn, setSelectedReturn] = useState<FlightResult | null>(null);
    const [expandedIdx, setExpandedIdx] = useState<number | null>(null);
    const [expandedReturnIdx, setExpandedReturnIdx] = useState<number | null>(null);

    // Filter sidebar
    const [filterStops, setFilterStops] = useState<number[]>([]);
    const [filterAirlines, setFilterAirlines] = useState<string[]>([]);
    const [filterTime, setFilterTime] = useState<string[]>([]);
    const [filterDuration, setFilterDuration] = useState<number>(48);
    const [filterPrice, setFilterPrice] = useState<number>(5000);

    const allPrices = [...outboundAll, ...returnAll].map(f => parseFloat(f.price));
    const maxPossiblePrice = allPrices.length > 0 ? Math.max(...allPrices) : 5000;
    const displayCurrency = outboundAll[0]?.currency || 'GBP';

    useEffect(() => {
        if (maxPossiblePrice > 0) {
            setFilterPrice(maxPossiblePrice);
        }
    }, [maxPossiblePrice]);

    const handleClearAll = () => {
        setFilterStops([]);
        setFilterAirlines([]);
        setFilterTime([]);
        setFilterDuration(48);
        setFilterPrice(maxPossiblePrice);
    };



    // ── Fetch ──
    useEffect(() => {
        if (!origin || !destination) { setLoading(false); return; }

        async function fetchData() {
            setLoading(true);
            setError(null);
            setOutboundAll([]); setReturnAll([]);
            setSelectedOutbound(null); setSelectedReturn(null);

            try {
                if (isRoundTrip) {
                    // Two separate calls for roundtrip
                    const [outRes, retRes] = await Promise.all([
                        searchFlights({ origin, destination, departureDate: departDate, adults: parseInt(adults, 10), cabin }),
                        searchFlights({ origin: destination, destination: origin, departureDate: returnDate, adults: parseInt(adults, 10), cabin }),
                    ]);
                    const outData = Array.isArray(outRes) ? outRes : (outRes as any).offers || [];
                    const retData = Array.isArray(retRes) ? retRes : (retRes as any).offers || [];
                    setOutboundAll(outData);
                    setOutboundFiltered(outData);
                    setReturnAll(retData);
                    setReturnFiltered(retData);
                } else {
                    const res = await searchFlights({ origin, destination, departureDate: departDate, adults: parseInt(adults, 10), cabin });
                    const data = Array.isArray(res) ? res : (res as any).offers || [];
                    setOutboundAll(data);
                    setOutboundFiltered(data);
                }
            } catch (err: any) {
                setError(err?.message || 'Search failed');
            } finally {
                setLoading(false);
            }
        }
        fetchData();
    }, [searchParams]);

    // ── Apply local filters ──
    useEffect(() => {
        let out = [...outboundAll];
        let ret = [...returnAll];
        if (filterStops.length > 0) {
            const stopsCheck = (stopsCount: number) => {
                if (filterStops.includes(0) && stopsCount === 0) return true;
                if (filterStops.includes(1) && stopsCount === 1) return true;
                if (filterStops.includes(2) && stopsCount >= 2) return true;
                return false;
            };
            out = out.filter(f => stopsCheck(f.stops));
            ret = ret.filter(f => stopsCheck(f.stops));
        }
        if (filterAirlines.length > 0) {
            out = out.filter(f => filterAirlines.includes(f.airlineCode));
            ret = ret.filter(f => f.airlineCode && filterAirlines.includes(f.airlineCode));
        }
        if (filterTime.length > 0) {
            const timeCheck = (timeStr: string) => {
                if (!timeStr) return false;
                const hour = parseInt(timeStr.split(':')[0], 10);
                if (filterTime.includes('morning') && hour >= 6 && hour < 12) return true;
                if (filterTime.includes('afternoon') && hour >= 12 && hour < 18) return true;
                if (filterTime.includes('evening') && hour >= 18 && hour < 24) return true;
                if (filterTime.includes('night') && (hour >= 0 && hour < 6)) return true;
                return false;
            };
            out = out.filter(f => timeCheck(f.departureTime));
            ret = ret.filter(f => timeCheck(f.departureTime));
        }
        if (filterDuration < 48) {
            const durCheck = (durStr: string) => {
                if (!durStr) return true;
                const match = durStr.match(/(\d+)h/);
                const h = match ? parseInt(match[1], 10) : 0;
                const mMatch = durStr.match(/(\d+)m/);
                const m = mMatch ? parseInt(mMatch[1], 10) : 0;
                return (h + m/60) <= filterDuration;
            };
            out = out.filter(f => durCheck(f.duration));
            ret = ret.filter(f => durCheck(f.duration));
        }
        if (filterPrice < maxPossiblePrice) {
            out = out.filter(f => parseFloat(f.price) <= filterPrice);
            ret = ret.filter(f => parseFloat(f.price) <= filterPrice);
        }
        setOutboundFiltered(out);
        setReturnFiltered(ret);
    }, [outboundAll, returnAll, filterStops, filterAirlines, filterTime, filterDuration, filterPrice]);

    // ── Sorted results ──
    const outboundSorted = sortFlights(outboundFiltered, outboundSort);
    const returnSorted = sortFlights(returnFiltered, returnSort);

    const [showModifySearch, setShowModifySearch] = useState(false);

    // ── Badge helpers ──
    const outCheapest = outboundFiltered.length ? [...outboundFiltered].sort((a, b) => parseFloat(a.price) - parseFloat(b.price))[0] : null;
    const outFastest = outboundFiltered.length ? [...outboundFiltered].sort((a, b) => (a.durationMinutes || 0) - (b.durationMinutes || 0))[0] : null;
    const retCheapest = returnFiltered.length ? [...returnFiltered].sort((a, b) => parseFloat(a.price) - parseFloat(b.price))[0] : null;
    const retFastest = returnFiltered.length ? [...returnFiltered].sort((a, b) => (a.durationMinutes || 0) - (b.durationMinutes || 0))[0] : null;

    // All airlines across both legs for filter sidebar
    const allAirlines = Array.from(new Set([...outboundAll, ...returnAll].map(f => f.airlineCode))).filter(Boolean);

    // ── Combined price ──
    const combinedPrice = (selectedOutbound && selectedReturn)
        ? (parseFloat(selectedOutbound.price) + parseFloat(selectedReturn.price)).toFixed(2)
        : null;
    const priceCurrency = selectedOutbound?.currency || selectedReturn?.currency || 'GBP';

    const handleBook = () => {
        const state = { flight: selectedOutbound, returnFlight: selectedReturn, isRoundTrip: true };
        if (!isAuthenticated) {
            setPendingFlight(state);
            setShowLoginGate(true);
        } else {
            navigate('/fare-select', { state });
        }
    };

    /* ═══ RENDER ═══ */
    return (
        <div className={`min-h-screen bg-[#021A14] arabian-lattice font-sans text-[#FBF8F1] relative overflow-x-hidden ${language === 'ar' ? 'dir-rtl' : ''} ${isRoundTrip ? 'pb-28' : ''}`}>
            <div className="fixed inset-0 z-0 pointer-events-none">
                <div className="absolute -top-40 right-0 w-[640px] h-[640px] bg-[#064E3B]/35 rounded-full blur-[160px]" />
                <div className="absolute bottom-0 -left-32 w-[520px] h-[520px] bg-[#D4AF37]/10 rounded-full blur-[150px]" />
            </div>

            <div className="relative z-[100]">
                <Navbar />
            </div>

            {/* Sticky Command Header */}
            <div className="bg-[#021A14]/95 text-[#FBF8F1] py-4 shadow-2xl sticky top-0 md:top-20 z-40 backdrop-blur-2xl border-b border-[#D4AF37]/20">
                <div className="max-w-[1440px] mx-auto px-6 lg:px-12 flex items-center justify-between">
                    <div className="flex items-center gap-5">
                        <button 
                            onClick={() => navigate('/')} 
                            className="w-10 h-10 rounded-full bg-[#03281E] border border-[#D4AF37]/25 flex items-center justify-center hover:bg-[#D4AF37] hover:text-[#021A14] text-[#D4AF37] transition-all group"
                        >
                            <span className="text-xl group-hover:-translate-x-0.5 transition-transform">←</span>
                        </button>
                        
                        <div className="flex flex-col min-w-0">
                            <div className="flex items-center gap-2 md:gap-3">
                                <span className="font-serif text-xl md:text-2xl font-bold tracking-tight text-[#FBF8F1] truncate">{origin}</span>
                                <div className="flex items-center gap-1.5 px-3 py-0.5 bg-[#03281E] rounded-full border border-[#D4AF37]/30 shrink-0">
                                    <span className="text-[#D4AF37] text-xs">✈</span>
                                    <span className="text-[9px] font-black uppercase tracking-widest text-[#F3E5AB] hidden xs:inline">Corridor</span>
                                </div>
                                <span className="font-serif text-xl md:text-2xl font-bold tracking-tight text-[#FBF8F1] truncate">{destination}</span>
                            </div>
                            <div className="flex items-center gap-3 mt-1 text-[10px] font-bold text-[#C7D6CF]/75 uppercase tracking-widest">
                                <span>{departDate} {returnDate ? ` – ${returnDate}` : ''}</span>
                                <div className="w-1 h-1 rounded-full bg-[#D4AF37]" />
                                <span>{adults} Passengers</span>
                                <div className="w-1 h-1 rounded-full bg-[#D4AF37]" />
                                <span className="text-[#D4AF37]">{cabin}</span>
                            </div>
                        </div>
                    </div>

                    <div className="flex items-center gap-2 md:gap-4">
                        <div className="hidden sm:flex flex-col items-end mr-2 md:mr-4">
                            <span className="text-[10px] font-black text-emerald-400 uppercase tracking-[0.2em] mb-0.5">Live Fares</span>
                            <span className="text-[9px] font-bold text-[#C7D6CF]/60 uppercase tracking-widest text-right">GDS Synced</span>
                        </div>
                        <button 
                            onClick={() => setShowModifySearch(!showModifySearch)}
                            className={`px-5 md:px-6 py-2.5 rounded-xl md:rounded-2xl border transition-all text-[10px] md:text-xs font-black uppercase tracking-widest ${showModifySearch ? 'bg-[#D4AF37] text-[#021A14] border-[#D4AF37] shadow-lg shadow-[#D4AF37]/25' : 'bg-[#03281E] hover:bg-[#064E3B] border-[#D4AF37]/30 text-[#F3E5AB]'}`}
                        >
                            {showModifySearch ? 'Close' : 'Modify'}
                        </button>
                    </div>
                </div>

                {showModifySearch && (
                    <div className="animate-[slideDown_0.3s_ease-out]">
                        <HorizontalFlightSearch 
                            initialOrigin={origin}
                            initialDestination={destination}
                            initialDepart={departDate}
                            initialReturn={returnDate || ''}
                            initialAdults={parseInt(adults)}
                            initialCabin={cabin}
                            onSearchSuccess={() => setShowModifySearch(false)}
                        />
                    </div>
                )}
            </div>

            <main className="max-w-[1440px] mx-auto px-6 lg:px-12 pt-8 pb-16 relative z-10">
                {loading && (
                    <div className="py-8 space-y-4">
                        <div className="flex items-center gap-3 mb-6">
                            <svg className="animate-spin h-5 w-5 text-[#D4AF37]" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" /><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" /></svg>
                            <span className="text-sm font-bold text-[#F3E5AB]">Searching routes from {origin} → {destination}...</span>
                        </div>
                        {[1, 2, 3, 4, 5, 6].map(i => (
                            <div key={i} className="editorial-card rounded-3xl p-6 animate-pulse" style={{ animationDelay: `${i * 100}ms` }}>
                                <div className="flex items-center gap-4">
                                    <div className="w-12 h-12 bg-[#021A14] rounded-xl shrink-0" />
                                    <div className="flex-1 space-y-2.5">
                                        <div className="flex items-center justify-between">
                                            <div className="h-5 bg-[#064E3B]/50 rounded-lg w-16" />
                                            <div className="h-3 bg-[#064E3B]/40 rounded-lg w-20" />
                                            <div className="h-5 bg-[#064E3B]/50 rounded-lg w-16" />
                                        </div>
                                        <div className="flex items-center justify-between">
                                            <div className="h-3 bg-[#021A14] rounded w-10" />
                                            <div className="flex-1 mx-4 h-px bg-[#D4AF37]/20" />
                                            <div className="h-3 bg-[#021A14] rounded w-10" />
                                        </div>
                                    </div>
                                    <div className="shrink-0 space-y-2 text-right">
                                        <div className="h-6 bg-[#D4AF37]/20 rounded-lg w-20 ml-auto" />
                                        <div className="h-8 bg-[#064E3B]/40 rounded-lg w-16 ml-auto" />
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                )}

                {error && (
                    <div className="text-base text-rose-200 editorial-card border-rose-500/35 rounded-3xl px-8 py-8 text-center max-w-xl mx-auto">
                        <p className="font-serif text-xl font-bold text-[#FBF8F1] mb-2">{t('searchFailed')}</p>
                        <p className="text-sm text-[#C7D6CF]">{error}</p>
                        <button onClick={() => navigate('/')} className="mt-6 text-xs font-black uppercase tracking-widest px-6 py-3 bg-[#D4AF37] text-[#021A14] rounded-xl hover:bg-[#c49b2a] transition shadow-lg">{t('goBack')}</button>
                    </div>
                )}

                {/* ═══ ROUNDTRIP LAYOUT ═══ */}
                {!loading && !error && isRoundTrip && (
                    <div className="flex gap-8 items-start">
                        <aside className="hidden lg:block w-[280px] shrink-0 space-y-6 sticky top-28">
                            <div className="editorial-card rounded-[32px] p-8">
                                <div className="flex items-center justify-between mb-6 pb-4 border-b border-[#D4AF37]/15">
                                    <h3 className="font-serif text-xl font-bold text-[#FBF8F1] tracking-tight">Filters</h3>
                                    <button onClick={handleClearAll} className="text-[10px] font-black text-[#D4AF37] uppercase tracking-widest hover:underline">Clear All</button>
                                </div>

                                <div className="bg-[#021A14] rounded-2xl p-6 border border-[#D4AF37]/25 mb-6">
                                    <div className="w-9 h-9 rounded-xl bg-[#D4AF37]/15 border border-[#D4AF37]/30 flex items-center justify-center mb-4">
                                        <span className="text-[#D4AF37] text-lg">✦</span>
                                    </div>
                                    <h4 className="font-serif text-base font-bold text-[#FBF8F1] mb-1">Arabia Beyond AI</h4>
                                    <p className="text-xs text-[#C7D6CF]/75 leading-relaxed">Optimal Saudi &amp; global connections ranked by punctuality and comfort.</p>
                                </div>

                                <div className="space-y-8">
                                    <div>
                                        <h4 className="text-[11px] font-black text-[#D4AF37] uppercase tracking-[0.2em] mb-4">Stops</h4>
                                        <div className="space-y-3">
                                            {[
                                                { label: 'Non-stop', count: 0 },
                                                { label: '1 Stop', count: 1 },
                                                { label: '2+ Stops', count: 2 }
                                            ].map((s, idx) => (
                                                <label key={idx} className="flex items-center justify-between group cursor-pointer">
                                                    <span className="text-sm font-semibold text-[#C7D6CF] group-hover:text-[#F3E5AB] transition-colors">{s.label}</span>
                                                    <input 
                                                        type="checkbox" 
                                                        checked={filterStops.includes(s.count)}
                                                        onChange={e => setFilterStops(prev => e.target.checked ? [...prev, s.count] : prev.filter(c => c !== s.count))}
                                                        className="w-4 h-4 rounded border-[#D4AF37]/40 bg-[#021A14] text-[#D4AF37] accent-[#D4AF37]" 
                                                    />
                                                </label>
                                            ))}
                                        </div>
                                    </div>

                                    <div>
                                        <h4 className="text-[11px] font-black text-[#D4AF37] uppercase tracking-[0.2em] mb-4">Airlines</h4>
                                        <div className="space-y-3 max-h-[300px] overflow-y-auto custom-scrollbar pr-2">
                                            {allAirlines.map(code => (
                                                <label key={code} className="flex items-center justify-between group cursor-pointer">
                                                    <div className="flex items-center gap-3 min-w-0">
                                                        <span className="w-6 h-6 rounded-md bg-white p-0.5 flex items-center justify-center shrink-0">
                                                            <img src={`https://images.kiwi.com/airlines/64/${code}.png`} alt="" className="w-full h-full object-contain" />
                                                        </span>
                                                        <span className="text-sm font-semibold text-[#C7D6CF] group-hover:text-[#F3E5AB] transition-colors truncate">
                                                            {COMMON_AIRLINES[code] || code}
                                                        </span>
                                                    </div>
                                                    <input 
                                                        type="checkbox" 
                                                        checked={filterAirlines.includes(code)}
                                                        onChange={e => setFilterAirlines(prev => e.target.checked ? [...prev, code] : prev.filter(c => c !== code))}
                                                        className="w-4 h-4 rounded border-[#D4AF37]/40 bg-[#021A14] text-[#D4AF37] accent-[#D4AF37] shrink-0" 
                                                    />
                                                </label>
                                            ))}
                                        </div>
                                    </div>
                                    <AdvancedFilters 
                                        filterTime={filterTime} setFilterTime={setFilterTime} 
                                        filterDuration={filterDuration} setFilterDuration={setFilterDuration}
                                        filterPrice={filterPrice} setFilterPrice={setFilterPrice}
                                        maxPossiblePrice={maxPossiblePrice}
                                        convertPrice={convertPrice}
                                        currency={displayCurrency}
                                    />
                                </div>
                            </div>
                        </aside>

                        {/* TWO COLUMNS */}
                        <div className="flex-1 min-w-0 grid grid-cols-1 xl:grid-cols-2 gap-6">
                            {/* OUTBOUND COLUMN */}
                            <div className="min-w-0">
                                <DateCarousel currentDateStr={departDate} onDateSelect={(newDate) => {
                                    const params = new URLSearchParams(searchParams);
                                    params.set('depart', newDate);
                                    navigate(`/flights?${params.toString()}`);
                                }} />

                                <div className="flex items-center justify-between mb-4">
                                    <div>
                                        <h2 className="font-serif text-xl font-bold text-[#FBF8F1] uppercase tracking-tight">{origin} → {destination}</h2>
                                        <p className="text-xs text-[#C7D6CF]/75 font-bold uppercase tracking-widest">{outboundFiltered.length} Outbound Options</p>
                                    </div>
                                </div>

                                <div className="mb-4">
                                    <SortTabs mode={outboundSort} setMode={setOutboundSort} cheapestPrice={outCheapest?.price} fastestTime={outFastest?.duration} convertPrice={convertPrice} currency={outCheapest?.currency} />
                                </div>

                                <div className="space-y-1">
                                    {outboundSorted.map((f, i) => (
                                        <FlightCard
                                            key={i}
                                            flight={f}
                                            isCheapest={outCheapest ? f.price === outCheapest.price && f.flightNumbers === outCheapest.flightNumbers : false}
                                            isFastest={outFastest ? f.durationMinutes === outFastest.durationMinutes && f.flightNumbers === outFastest.flightNumbers && f.price !== outCheapest?.price : false}
                                            isSelected={selectedOutbound?.flightNumbers === f.flightNumbers && selectedOutbound?.price === f.price}
                                            onSelect={() => setSelectedOutbound(f)}
                                            convertPrice={convertPrice}
                                            isExpanded={expandedIdx === i}
                                            onToggleExpand={() => setExpandedIdx(expandedIdx === i ? null : i)}
                                        />
                                    ))}
                                    {outboundSorted.length === 0 && (
                                        <div className="text-center py-10 editorial-card rounded-2xl text-[#C7D6CF] text-sm">No outbound flights found for this date.</div>
                                    )}
                                </div>
                            </div>

                            {/* RETURN COLUMN */}
                            <div className="min-w-0">
                                <DateCarousel currentDateStr={returnDate} onDateSelect={(newDate) => {
                                    const params = new URLSearchParams(searchParams);
                                    params.set('return', newDate);
                                    navigate(`/flights?${params.toString()}`);
                                }} />

                                <div className="flex items-center justify-between mb-4">
                                    <div>
                                        <h2 className="font-serif text-xl font-bold text-[#FBF8F1] uppercase tracking-tight">{destination} → {origin}</h2>
                                        <p className="text-xs text-[#C7D6CF]/75 font-bold uppercase tracking-widest">{returnFiltered.length} Return Options</p>
                                    </div>
                                </div>

                                <div className="mb-4">
                                    <SortTabs mode={returnSort} setMode={setReturnSort} cheapestPrice={retCheapest?.price} fastestTime={retFastest?.duration} convertPrice={convertPrice} currency={retCheapest?.currency} />
                                </div>

                                <div className="space-y-1">
                                    {returnSorted.map((f, i) => (
                                        <FlightCard
                                            key={i}
                                            flight={f}
                                            isCheapest={retCheapest ? f.price === retCheapest.price && f.flightNumbers === retCheapest.flightNumbers : false}
                                            isFastest={retFastest ? f.durationMinutes === retFastest.durationMinutes && f.flightNumbers === retFastest.flightNumbers && f.price !== retCheapest?.price : false}
                                            isSelected={selectedReturn?.flightNumbers === f.flightNumbers && selectedReturn?.price === f.price}
                                            onSelect={() => setSelectedReturn(f)}
                                            convertPrice={convertPrice}
                                            isExpanded={expandedReturnIdx === i}
                                            onToggleExpand={() => setExpandedReturnIdx(expandedReturnIdx === i ? null : i)}
                                        />
                                    ))}
                                    {returnSorted.length === 0 && (
                                        <div className="text-center py-10 editorial-card rounded-2xl text-[#C7D6CF] text-sm">No return flights found for this date.</div>
                                    )}
                                </div>
                            </div>
                        </div>
                    </div>
                )}

                {/* ═══ ONE-WAY LAYOUT ═══ */}
                {!loading && !error && !isRoundTrip && (
                    <div className="flex gap-8 items-start">
                        <aside className="hidden lg:block w-[280px] shrink-0 space-y-6 sticky top-28">
                            <div className="editorial-card rounded-[32px] p-8">
                                <div className="flex items-center justify-between mb-6 pb-4 border-b border-[#D4AF37]/15">
                                    <h3 className="font-serif text-xl font-bold text-[#FBF8F1] tracking-tight">Filters</h3>
                                    <button onClick={handleClearAll} className="text-[10px] font-black text-[#D4AF37] uppercase tracking-widest hover:underline">Clear All</button>
                                </div>

                                <div className="space-y-8">
                                    <div>
                                        <h4 className="text-[11px] font-black text-[#D4AF37] uppercase tracking-[0.2em] mb-4">Stops</h4>
                                        <div className="space-y-3">
                                            {[
                                                { label: 'Non-stop', count: 0 },
                                                { label: '1 Stop', count: 1 },
                                                { label: '2+ Stops', count: 2 }
                                            ].map((s, idx) => (
                                                <label key={idx} className="flex items-center justify-between group cursor-pointer">
                                                    <span className="text-sm font-semibold text-[#C7D6CF] group-hover:text-[#F3E5AB] transition-colors">{s.label}</span>
                                                    <input 
                                                        type="checkbox" 
                                                        checked={filterStops.includes(s.count)}
                                                        onChange={e => setFilterStops(prev => e.target.checked ? [...prev, s.count] : prev.filter(c => c !== s.count))}
                                                        className="w-4 h-4 rounded border-[#D4AF37]/40 bg-[#021A14] text-[#D4AF37] accent-[#D4AF37]" 
                                                    />
                                                </label>
                                            ))}
                                        </div>
                                    </div>

                                    <div>
                                        <h4 className="text-[11px] font-black text-[#D4AF37] uppercase tracking-[0.2em] mb-4">Airlines</h4>
                                        <div className="space-y-3 max-h-[300px] overflow-y-auto custom-scrollbar pr-2">
                                            {allAirlines.map(code => (
                                                <label key={code} className="flex items-center justify-between group cursor-pointer">
                                                    <div className="flex items-center gap-3 min-w-0">
                                                        <span className="w-6 h-6 rounded-md bg-white p-0.5 flex items-center justify-center shrink-0">
                                                            <img src={`https://images.kiwi.com/airlines/64/${code}.png`} alt="" className="w-full h-full object-contain" />
                                                        </span>
                                                        <span className="text-sm font-semibold text-[#C7D6CF] group-hover:text-[#F3E5AB] transition-colors truncate">
                                                            {COMMON_AIRLINES[code] || code}
                                                        </span>
                                                    </div>
                                                    <input 
                                                        type="checkbox" 
                                                        checked={filterAirlines.includes(code)}
                                                        onChange={e => setFilterAirlines(prev => e.target.checked ? [...prev, code] : prev.filter(c => c !== code))}
                                                        className="w-4 h-4 rounded border-[#D4AF37]/40 bg-[#021A14] text-[#D4AF37] accent-[#D4AF37] shrink-0" 
                                                    />
                                                </label>
                                            ))}
                                        </div>
                                    </div>

                                    <AdvancedFilters 
                                        filterTime={filterTime} setFilterTime={setFilterTime} 
                                        filterDuration={filterDuration} setFilterDuration={setFilterDuration}
                                        filterPrice={filterPrice} setFilterPrice={setFilterPrice}
                                        maxPossiblePrice={maxPossiblePrice}
                                        convertPrice={convertPrice}
                                        currency={displayCurrency}
                                    />
                                </div>
                            </div>

                            <div className="editorial-card border-[#D4AF37]/30 rounded-[32px] p-7">
                                <div className="w-10 h-10 rounded-xl bg-[#D4AF37]/15 border border-[#D4AF37]/35 flex items-center justify-center mb-4">
                                    <span className="text-[#D4AF37] text-lg">✦</span>
                                </div>
                                <h4 className="font-serif text-lg font-bold text-[#FBF8F1] mb-1.5">Arabia Beyond Concierge</h4>
                                <p className="text-xs text-[#C7D6CF]/75 leading-relaxed">Flexible fares and preferred Gulf &amp; European carriers curated in real time.</p>
                            </div>
                        </aside>

                        <div className="flex-1 min-w-0">
                            <div className="flex flex-col gap-6 mb-6">
                                <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
                                    <div className="space-y-1.5">
                                        <h2 className="font-serif text-3xl md:text-5xl font-bold text-[#FBF8F1] tracking-tight">
                                            {t('flightsFrom')} <span className="text-[#D4AF37]">{origin}</span> {t('flightsTo')} <span className="text-[#D4AF37]">{destination}</span>
                                        </h2>
                                        <p className="text-xs font-bold text-[#C7D6CF]/80 uppercase tracking-[0.2em]">
                                            {outboundFiltered.length} Flights Found • {departDate}
                                        </p>
                                    </div>

                                    <div className="flex items-center gap-1.5 p-1.5 editorial-glass rounded-2xl self-start md:self-auto">
                                        <button onClick={() => setOutboundSort('price')}
                                            className={`px-5 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${outboundSort === 'price' ? 'bg-[#D4AF37] text-[#021A14] shadow-lg' : 'text-[#C7D6CF] hover:text-[#FBF8F1]'}`}>
                                            {t('cheapest')}
                                        </button>
                                        <button onClick={() => setOutboundSort('fastest')}
                                            className={`px-5 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${outboundSort === 'fastest' ? 'bg-[#D4AF37] text-[#021A14] shadow-lg' : 'text-[#C7D6CF] hover:text-[#FBF8F1]'}`}>
                                            {t('fastest')}
                                        </button>
                                        <button onClick={() => setOutboundSort('smart')}
                                            className={`px-5 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${outboundSort === 'smart' ? 'bg-[#D4AF37] text-[#021A14] shadow-lg' : 'text-[#C7D6CF] hover:text-[#FBF8F1]'}`}>
                                            {t('best')}
                                        </button>
                                    </div>
                                </div>
                            </div>

                            <div className="w-full space-y-4">
                                <div className="mb-6">
                                    <DateCarousel currentDateStr={departDate} onDateSelect={(newDate) => {
                                        const params = new URLSearchParams(searchParams);
                                        params.set('depart', newDate);
                                        navigate(`/flights?${params.toString()}`);
                                    }} />
                                </div>

                                <div className="space-y-6">
                                    {outboundSorted.length > 0 ? (
                                        outboundSorted.map((f, i) => (
                                            <FlightCard
                                                key={i}
                                                flight={f}
                                                isCheapest={outCheapest ? f.price === outCheapest.price && f.flightNumbers === outCheapest.flightNumbers : false}
                                                isFastest={outFastest ? f.durationMinutes === outFastest.durationMinutes && f.flightNumbers === outFastest.flightNumbers && f.price !== outCheapest?.price : false}
                                                isSelected={false}
                                                convertPrice={convertPrice}
                                                isExpanded={expandedIdx === i}
                                                onToggleExpand={() => setExpandedIdx(expandedIdx === i ? null : i)}
                                                onSelect={() => {
                                                    const st = { flight: { ...f, cabin: f.cabin || cabin } };
                                                    if (!isAuthenticated) {
                                                        setPendingFlight(st);
                                                        setShowLoginGate(true);
                                                    } else {
                                                        navigate('/fare-select', { state: st });
                                                    }
                                                }}
                                            />
                                        ))
                                    ) : (
                                        <div className="mt-12 text-center editorial-card rounded-3xl p-12">
                                            <span className="text-4xl mb-4 block">✈️</span>
                                            <p className="font-serif text-2xl font-bold text-[#FBF8F1] mb-2">{t('noFlights')}</p>
                                            <p className="text-sm text-[#C7D6CF] max-w-sm mx-auto">Try adjusting your dates or relaxing active filters.</p>
                                            <button onClick={() => navigate('/')} className="mt-6 text-xs font-black uppercase tracking-widest px-6 py-3 bg-[#D4AF37] text-[#021A14] rounded-xl hover:bg-[#c49b2a] transition">New Search</button>
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>
                    </div>
                )}

                {!loading && !error && isRoundTrip && outboundSorted.length === 0 && returnSorted.length === 0 && (
                    <div className="mt-12 text-center editorial-card rounded-3xl p-12">
                        <span className="text-4xl mb-4 block">✈️</span>
                        <p className="font-serif text-2xl font-bold text-[#FBF8F1] mb-2">{t('noFlights')}</p>
                        <p className="text-sm text-[#C7D6CF] max-w-sm mx-auto">Try adjusting your search criteria, dates, or nearby airports.</p>
                        <button onClick={() => navigate('/')} className="mt-6 text-xs font-black uppercase tracking-widest px-6 py-3 bg-[#D4AF37] text-[#021A14] rounded-xl hover:bg-[#c49b2a] transition">New Search</button>
                    </div>
                )}
            </main>

            {/* ═══ STICKY BOTTOM BAR (roundtrip) ═══ */}
            {isRoundTrip && (selectedOutbound || selectedReturn) && (
                <div className="fixed bottom-0 left-0 right-0 bg-[#01130E]/95 backdrop-blur-xl border-t border-[#D4AF37]/30 shadow-[0_-12px_40px_rgba(0,0,0,0.65)] z-40">
                    <div className="max-w-7xl mx-auto px-4 md:px-6 h-20 flex items-center justify-between gap-5">
                        <div className="flex items-center gap-5 flex-1 min-w-0">
                            {selectedOutbound ? (
                                <div className="flex items-center gap-3 min-w-0">
                                    <div className="shrink-0">
                                        <div className="text-[10px] text-[#D4AF37] font-black uppercase tracking-widest">Onward</div>
                                        <div className="text-xs text-[#C7D6CF] truncate max-w-[140px]">{COMMON_AIRLINES[selectedOutbound.airlineCode] || selectedOutbound.airlineCode}</div>
                                    </div>
                                    <div className="flex items-center gap-2.5">
                                        <div className="w-7 h-7 rounded-lg bg-white p-0.5 shrink-0">
                                            <img src={`https://images.kiwi.com/airlines/64/${selectedOutbound.airlineCode}.png`} alt="" className="w-full h-full object-contain" />
                                        </div>
                                        <span className="font-serif text-lg font-bold text-[#FBF8F1]">{selectedOutbound.departureTime}</span>
                                        <span className="text-xs text-[#D4AF37]">→</span>
                                        <span className="font-serif text-lg font-bold text-[#FBF8F1]">{selectedOutbound.arrivalTime}</span>
                                    </div>
                                </div>
                            ) : (
                                <div className="text-sm text-[#C7D6CF]/70">Select an outbound flight</div>
                            )}

                            <div className="h-8 w-px bg-[#D4AF37]/25 shrink-0 hidden md:block" />

                            {selectedReturn ? (
                                <div className="flex items-center gap-3 min-w-0">
                                    <div className="shrink-0">
                                        <div className="text-[10px] text-[#D4AF37] font-black uppercase tracking-widest">Return</div>
                                        <div className="text-xs text-[#C7D6CF] truncate max-w-[140px]">{COMMON_AIRLINES[selectedReturn.airlineCode] || selectedReturn.airlineCode}</div>
                                    </div>
                                    <div className="flex items-center gap-2.5">
                                        <div className="w-7 h-7 rounded-lg bg-white p-0.5 shrink-0">
                                            <img src={`https://images.kiwi.com/airlines/64/${selectedReturn.airlineCode}.png`} alt="" className="w-full h-full object-contain" />
                                        </div>
                                        <span className="font-serif text-lg font-bold text-[#FBF8F1]">{selectedReturn.departureTime}</span>
                                        <span className="text-xs text-[#D4AF37]">→</span>
                                        <span className="font-serif text-lg font-bold text-[#FBF8F1]">{selectedReturn.arrivalTime}</span>
                                    </div>
                                </div>
                            ) : (
                                <div className="text-sm text-[#C7D6CF]/70">Select a return flight</div>
                            )}
                        </div>

                        <div className="flex items-center gap-5 shrink-0">
                            <div className="text-right">
                                {combinedPrice ? (
                                    <>
                                        <div className="font-serif text-2xl font-bold text-[#F3E5AB]">{convertPrice(combinedPrice, priceCurrency)}</div>
                                        <div className="text-[10px] text-emerald-400 font-bold uppercase tracking-wider">Round-Trip Total</div>
                                    </>
                                ) : (
                                    <div className="text-sm text-[#C7D6CF]/70">Select both flights</div>
                                )}
                            </div>

                            <button
                                onClick={handleBook}
                                disabled={!selectedOutbound || !selectedReturn}
                                className="bg-[#D4AF37] hover:bg-[#c49b2a] text-[#021A14] font-black px-8 py-3 rounded-xl shadow-lg transition-all disabled:opacity-40 disabled:cursor-not-allowed text-xs uppercase tracking-widest"
                            >
                                Book Now
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* ═══ LOGIN GATE MODAL ═══ */}
            {showLoginGate && (
                <div className="fixed inset-0 bg-black/75 backdrop-blur-md z-[9999] flex items-center justify-center p-4 animate-[fadeIn_0.3s_ease-out]">
                    <div className="bg-[#03281E] border border-[#D4AF37]/35 rounded-3xl shadow-2xl max-w-md w-full p-8 text-center relative overflow-hidden">
                        <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-[#064E3B] via-[#D4AF37] to-[#064E3B]" />
                        <div className="w-16 h-16 bg-[#021A14] border border-[#D4AF37]/40 text-[#D4AF37] rounded-2xl flex items-center justify-center text-2xl mx-auto mb-5 shadow-lg">
                            <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" /></svg>
                        </div>
                        <h3 className="font-serif text-2xl font-bold text-[#FBF8F1] mb-2">Unlock Member Privileges</h3>
                        <p className="text-sm text-[#C7D6CF] mb-6 leading-relaxed">Sign in to earn Arabia Privilege points, access saved travellers, and retain itinerary history.</p>
                        <div className="space-y-3">
                            <button onClick={() => { setShowLoginGate(false); navigate('/auth'); }} className="w-full bg-[#D4AF37] text-[#021A14] font-black py-3.5 rounded-xl hover:bg-[#c49b2a] transition-colors shadow-lg text-xs uppercase tracking-widest flex items-center justify-center gap-2">
                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 16l-4-4m0 0l4-4m-4 4h14m-5 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h7a3 3 0 013 3v1" /></svg>
                                Sign In / Register
                            </button>
                            <button onClick={() => { setShowLoginGate(false); if (pendingFlight) navigate('/fare-select', { state: pendingFlight }); }} className="w-full bg-[#021A14] border border-[#D4AF37]/25 text-[#F3E5AB] font-bold py-3 rounded-xl hover:bg-[#064E3B] transition-colors text-xs uppercase tracking-widest">
                                Continue as Guest →
                            </button>
                        </div>
                        <div className="flex items-center justify-center gap-4 mt-5 text-[10px] text-[#C7D6CF]/70">
                            <span>✦ MT Licensed</span>
                            <span>✦ Transparent SAR Pricing</span>
                        </div>
                        <button onClick={() => setShowLoginGate(false)} className="absolute top-4 right-4 text-[#C7D6CF] hover:text-[#D4AF37] transition-colors">
                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
}
