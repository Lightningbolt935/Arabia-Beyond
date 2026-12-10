import React from 'react';

const COMMON_AIRLINES: Record<string, string> = {
    'SV': 'Saudia', 'XY': 'flynas', 'F3': 'flyadeal', 'RX': 'Riyadh Air',
    'BA': 'British Airways', 'EZ': 'easyJet', 'U2': 'easyJet', 'FR': 'Ryanair', 'EK': 'Emirates',
    'QR': 'Qatar Airways', 'VS': 'Virgin Atlantic', 'AF': 'Air France', 'LH': 'Lufthansa',
    'KL': 'KLM', 'AA': 'American Airlines', 'DL': 'Delta', 'UA': 'United Airlines',
};

export default function FlightSegmentCard({ flight, label }: { flight: any, label?: string }) {
    if (!flight) return null;

    return (
        <div className="bg-white border border-[#E6DEC8] rounded-2xl shadow-sm overflow-hidden flex flex-col">
            {label && (
                <div className="bg-[#FAF7F0] text-[#0B4232] text-[10px] font-extrabold px-4 py-2 border-b border-[#E6DEC8] uppercase tracking-[0.18em]">
                    {label}
                </div>
            )}
            <div className="p-4 flex items-center gap-4">
                <div className="w-12 h-12 rounded-xl flex items-center justify-center bg-white border border-[#E6DEC8] p-1.5 relative shrink-0">
                    {flight.airlineCode ? (
                        <img
                            src={`https://images.kiwi.com/airlines/64/${flight.airlineCode}.png`}
                            alt={flight.airlineCode}
                            className="w-full h-full object-contain"
                            onError={(e) => { const target = e.target as HTMLImageElement; target.style.display = 'none'; }}
                        />
                    ) : null}
                </div>
                <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between">
                        <div className="flex items-baseline gap-2">
                            <span className="font-display text-2xl font-bold text-[#0F241D]">{flight.departureTime || '--:--'}</span>
                            <span className="text-xs text-[#0B4232] font-extrabold tracking-wider">{flight.origin}</span>
                        </div>
                        <div className="flex-1 px-4 flex flex-col items-center">
                            <span className="text-[10px] text-[#5B6E66] font-semibold">{flight.duration}</span>
                            <div className="w-full h-px bg-[#D9CEB4] my-1.5 relative">
                                <div className="absolute inset-x-0 top-1/2 -translate-y-1/2 flex justify-between">
                                    <div className="w-1.5 h-1.5 rounded-full bg-[#C4942E]" />
                                    <div className="w-1.5 h-1.5 rounded-full bg-[#0B4232]" />
                                </div>
                            </div>
                            <span className="text-[10px] font-bold text-[#9C721B]">
                                {flight.stops === 0 ? 'Non-Stop' : `${flight.stops} Stop${flight.stops > 1 ? 's' : ''}`}
                            </span>
                        </div>
                        <div className="flex items-baseline gap-2 flex-row-reverse">
                            <span className="font-display text-2xl font-bold text-[#0F241D]">{flight.arrivalTime || '--:--'}</span>
                            <span className="text-xs text-[#0B4232] font-extrabold tracking-wider">{flight.destination}</span>
                        </div>
                    </div>
                    <div className="mt-2.5 text-xs text-[#5B6E66] font-medium flex items-center justify-between">
                        <span>{COMMON_AIRLINES[flight.airlineCode] || flight.airline || flight.airlineCode}</span>
                        <span className="text-[#0B4232] font-extrabold">
                            {flight.price ? `${flight.currency === 'SAR' ? 'SAR ' : flight.currency === 'GBP' ? '£' : (flight.currency || 'SAR ')}${flight.price}` : ''}
                        </span>
                    </div>
                </div>
            </div>
        </div>
    );
}
