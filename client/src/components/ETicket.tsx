import { forwardRef } from 'react';

export interface ETicketProps {
    pnr: string;
    bookingDate: string;
    orderId: string;
    paymentMethod: string;
    totalPrice: string;
    flight: any;
    returnFlight?: any;
    passengers: any[];
    contact: any;
    cancellationPlan: string;
    addons?: {
        selectedSeats?: any;
        seatPrice?: number;
        selectedMeals?: any;
        mealTotal?: number;
        selectedBaggage?: any;
        baggageTotal?: number;
        addInsurance?: boolean;
        insurancePrice?: number;
    };
    ticketNumbers?: string[];
    commissionBreakdown?: {
        basePrice: number;
        flatMarkup: number;
        routeMarkup: number;
        carrierMarkup: number;
        externalFee: number;
        serviceFee: number;
    };
}

// Premium QR-like visual pattern for e-ticket (no external dependency)
function QRPlaceholder({ value }: { value: string }) {
    // Generate a deterministic pattern based on the PNR
    const seed = value.split('').reduce((a, c) => a + c.charCodeAt(0), 0);
    const size = 17; // Larger grid for detail
    const blocks: boolean[][] = [];
    
    for (let r = 0; r < size; r++) {
        blocks[r] = [];
        for (let c = 0; c < size; c++) {
            // Standard QR corner patterns (7x7 zones usually, simplified here to 4x4)
            const isTopLeft = (r < 4 && c < 4);
            const isTopRight = (r < 4 && c > size - 5);
            const isBottomLeft = (r > size - 5 && c < 4);
            const isCorner = isTopLeft || isTopRight || isBottomLeft;
            
            // Corner design: outer border fixed, inner white border, inner black square
            const isOuterBorder = isCorner && (
                (r === 0 || r === 3 || c === 0 || c === 3) ||
                (r === 0 || r === 3 || c === size-1 || c === size-4) ||
                (r === size-1 || r === size-4 || c === 0 || c === 3)
            );
            const isInnerSquare = isCorner && (
                (r === 1.5 && c === 1.5) || // Approximate
                (r >= 1 && r <= 2 && c >= 1 && c <= 2) ||
                (r >= 1 && r <= 2 && c >= size-3 && c <= size-2) ||
                (r >= size-3 && r <= size-2 && c >= 1 && c <= 2)
            );
            
            // Random noise for the rest
            const hash = (Math.sin(seed * (r + 1) * (c + 1)) * 10000) % 1;
            blocks[r][c] = isOuterBorder || isInnerSquare || (hash > 0.4 && !isCorner);
        }
    }

    return (
        <div className="inline-block p-3 bg-white border border-slate-200 rounded-xl shadow-sm">
            <div className="grid grid-cols-[repeat(17,1fr)] gap-px" style={{ width: '100px', height: '100px' }}>
                {blocks.flat().map((filled, i) => (
                    <div key={i} className={`${filled ? 'bg-slate-900' : 'bg-white'}`} />
                ))}
            </div>
            <div className="mt-2 text-[8px] text-slate-400 font-mono text-center tracking-widest">{value}</div>
        </div>
    );
}

const ETicket = forwardRef<HTMLDivElement, ETicketProps>(({
    pnr, bookingDate, orderId, paymentMethod, totalPrice,
    flight, returnFlight, passengers, contact, cancellationPlan, addons, ticketNumbers,
    commissionBreakdown
}, ref) => {

    const isRoundTrip = !!returnFlight;

    return (
        <div
            ref={ref}
            className="w-[800px] bg-white text-slate-900 font-sans mx-auto relative overflow-hidden"
            style={{ minHeight: '1100px', margin: 0, padding: 0, fontFamily: "'Inter', 'Segoe UI', system-ui, sans-serif" }}
        >
            {/* ═══ HEADER ═══ */}
            <div className="bg-[#064E3B] text-white px-8 py-6 flex justify-between items-center">
                <div>
                    <h1 className="text-3xl font-black text-white tracking-tight mb-1">Arabia Beyond</h1>
                    <p className="text-xs text-emerald-100/80 uppercase tracking-[0.2em] font-bold">Electronic Ticket & Itinerary Receipt</p>
                </div>
                <div className="text-right">
                    <div className="text-[10px] text-emerald-100/80 font-bold uppercase tracking-wider mb-1">Booking Reference</div>
                    <div className="text-3xl font-black text-[#D4AF37] tracking-[0.15em] font-mono">{pnr}</div>
                </div>
            </div>
            <div className="h-1.5 bg-gradient-to-r from-[#D4AF37] via-[#f3e5ab] to-[#D4AF37]" />

            {/* ═══ BOOKING META ═══ */}
            <div className="px-8 py-4 bg-slate-50 border-b border-slate-200 grid grid-cols-4 gap-4 text-xs">
                <div><span className="text-slate-400 font-bold block">Date of Issue</span>{bookingDate}</div>
                <div><span className="text-slate-400 font-bold block">Order ID</span><span className="font-mono">{orderId}</span></div>
                <div><span className="text-slate-400 font-bold block">Payment</span>{paymentMethod.toUpperCase()} • {totalPrice}</div>
                <div><span className="text-slate-400 font-bold block">Contact</span>{contact?.email || 'N/A'}<br/>{contact?.phone || ''}</div>
            </div>

            {/* ═══ PASSENGER TABLE ═══ */}
            <div className="px-8 pt-6 pb-4">
                <h2 className="text-sm font-black text-[#064E3B] uppercase tracking-wider border-b-2 border-[#064E3B] pb-2 mb-3">Passenger Information</h2>
                <table className="w-full text-left text-xs">
                    <thead>
                        <tr className="bg-[#064E3B]/5 text-slate-700">
                            <th className="p-2.5 font-bold rounded-l-lg">Name</th>
                            <th className="p-2.5 font-bold">Type</th>
                            <th className="p-2.5 font-bold">Gender</th>
                            <th className="p-2.5 font-bold">DOB</th>
                            <th className="p-2.5 font-bold">Passport</th>
                            <th className="p-2.5 font-bold rounded-r-lg text-right">e-Ticket No.</th>
                        </tr>
                    </thead>
                    <tbody>
                        {passengers.map((p, i) => (
                            <tr key={i} className="border-b border-slate-100 last:border-0">
                                <td className="p-2.5 font-bold text-slate-800">{p.title?.toUpperCase()} {p.firstName?.toUpperCase()} {p.lastName?.toUpperCase()}</td>
                                <td className="p-2.5">{p.type === 'child' ? 'Child' : p.type === 'infant' ? 'Infant' : 'Adult'}</td>
                                <td className="p-2.5">{p.gender || '—'}</td>
                                <td className="p-2.5">{p.dob || '—'}</td>
                                <td className="p-2.5 font-mono text-slate-500">{p.passportNo || '—'}</td>
                                <td className="p-2.5 text-right font-mono text-slate-500 text-[10px]">
                                    {ticketNumbers && ticketNumbers[i] ? ticketNumbers[i] : 'PENDING'}
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>

            {/* ═══ FLIGHT ITINERARY ═══ */}
            <div className="px-8 pt-2 pb-4">
                <h2 className="text-sm font-black text-[#064E3B] uppercase tracking-wider border-b-2 border-[#064E3B] pb-2 mb-4">Flight Itinerary</h2>

                {/* Outbound */}
                <div className="border border-slate-200 rounded-xl overflow-hidden mb-4">
                    <div className="bg-[#064E3B] px-5 py-2.5 flex justify-between items-center">
                        <div className="flex items-center gap-3">
                            <span className="bg-[#D4AF37] text-[#022C22] px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider">Outbound</span>
                            <span className="text-white text-sm font-bold">{flight.origin} → {flight.destination}</span>
                        </div>
                        <span className="text-white/70 text-xs font-medium">{flight.departureDate || bookingDate}</span>
                    </div>
                    <div className="p-5 flex gap-6">
                        <div className="w-1/4 pr-4 border-r border-slate-100">
                            <div className="font-black text-slate-800 text-sm">{flight.airline || flight.airlineCode}</div>
                            <div className="text-xs text-slate-500">Flight {flight.flightNumbers}</div>
                            <div className="text-[10px] text-slate-400 mt-2">Class: Economy</div>
                            <div className="text-[10px] text-slate-400">Baggage: 15kg</div>
                            <div className="text-[10px] text-slate-400">Status: <span className="text-emerald-600 font-bold">CONFIRMED</span></div>
                        </div>
                        <div className="flex-1 flex justify-between items-center">
                            <div>
                                <div className="text-2xl font-black">{flight.departureTime}</div>
                                <div className="text-xs font-bold text-slate-600 mt-1">{flight.origin}</div>
                                <div className="text-[10px] text-slate-400">Terminal 1</div>
                            </div>
                            <div className="flex flex-col items-center flex-1 px-6">
                                <span className="text-[10px] font-bold text-slate-400 mb-1">{flight.duration}</span>
                                <div className="w-full flex items-center">
                                    <div className="w-2.5 h-2.5 rounded-full bg-[#D4AF37] shrink-0" />
                                    <div className="flex-1 h-px bg-slate-300 relative">
                                        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-slate-400">✈</div>
                                    </div>
                                    <div className="w-2.5 h-2.5 rounded-full bg-slate-400 shrink-0" />
                                </div>
                                <span className="text-[10px] text-slate-400 mt-1">{flight.stops === 0 ? 'Non-stop' : `${flight.stops} Stop`}</span>
                            </div>
                            <div className="text-right">
                                <div className="text-2xl font-black">{flight.arrivalTime}</div>
                                <div className="text-xs font-bold text-slate-600 mt-1">{flight.destination}</div>
                                <div className="text-[10px] text-slate-400">Terminal 3</div>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Return */}
                {isRoundTrip && returnFlight && (
                    <div className="border border-slate-200 rounded-xl overflow-hidden mb-4">
                        <div className="bg-[#064E3B] px-5 py-2.5 flex justify-between items-center">
                            <div className="flex items-center gap-3">
                                <span className="bg-[#D4AF37] text-[#022C22] px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider">Return</span>
                                <span className="text-white text-sm font-bold">{returnFlight.origin} → {returnFlight.destination}</span>
                            </div>
                            <span className="text-white/70 text-xs font-medium">{returnFlight.departureDate || bookingDate}</span>
                        </div>
                        <div className="p-5 flex gap-6">
                            <div className="w-1/4 pr-4 border-r border-slate-100">
                                <div className="font-black text-slate-800 text-sm">{returnFlight.airline || returnFlight.airlineCode}</div>
                                <div className="text-xs text-slate-500">Flight {returnFlight.flightNumbers}</div>
                                <div className="text-[10px] text-slate-400 mt-2">Class: Economy</div>
                                <div className="text-[10px] text-slate-400">Status: <span className="text-emerald-600 font-bold">CONFIRMED</span></div>
                            </div>
                            <div className="flex-1 flex justify-between items-center">
                                <div>
                                    <div className="text-2xl font-black">{returnFlight.departureTime}</div>
                                    <div className="text-xs font-bold text-slate-600 mt-1">{returnFlight.origin}</div>
                                </div>
                                <div className="flex flex-col items-center flex-1 px-6">
                                    <span className="text-[10px] font-bold text-slate-400 mb-1">{returnFlight.duration}</span>
                                    <div className="w-full flex items-center">
                                        <div className="w-2.5 h-2.5 rounded-full bg-[#D4AF37] shrink-0" />
                                        <div className="flex-1 h-px bg-slate-300 relative">
                                            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-slate-400">✈</div>
                                        </div>
                                        <div className="w-2.5 h-2.5 rounded-full bg-slate-400 shrink-0" />
                                    </div>
                                    <span className="text-[10px] text-slate-400 mt-1">{returnFlight.stops === 0 ? 'Non-stop' : `${returnFlight.stops} Stop`}</span>
                                </div>
                                <div className="text-right">
                                    <div className="text-2xl font-black">{returnFlight.arrivalTime}</div>
                                    <div className="text-xs font-bold text-slate-600 mt-1">{returnFlight.destination}</div>
                                </div>
                            </div>
                        </div>
                    </div>
                )}
            </div>

            {/* ═══ ADD-ONS SUMMARY ═══ */}
            {addons && (addons.seatPrice || addons.mealTotal || addons.baggageTotal || addons.insurancePrice) ? (
                <div className="px-8 pb-4">
                    <h2 className="text-sm font-black text-[#064E3B] uppercase tracking-wider border-b-2 border-[#064E3B] pb-2 mb-3">Add-ons & Extras</h2>
                    <div className="grid grid-cols-2 gap-3">
                        {(addons.seatPrice ?? 0) > 0 && (
                            <div className="bg-slate-50 rounded-lg p-3 border border-slate-100">
                                <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Seat Selection</div>
                                <div className="text-sm font-bold text-slate-800 mt-1">SAR {addons.seatPrice?.toFixed(2)}</div>
                            </div>
                        )}
                        {(addons.mealTotal ?? 0) > 0 && (
                            <div className="bg-slate-50 rounded-lg p-3 border border-slate-100">
                                <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">In-Flight Meals</div>
                                <div className="text-sm font-bold text-slate-800 mt-1">SAR {addons.mealTotal?.toFixed(2)}</div>
                            </div>
                        )}
                        {(addons.baggageTotal ?? 0) > 0 && (
                            <div className="bg-slate-50 rounded-lg p-3 border border-slate-100">
                                <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Extra Baggage</div>
                                <div className="text-sm font-bold text-slate-800 mt-1">SAR {addons.baggageTotal?.toFixed(2)}</div>
                            </div>
                        )}
                        {addons.addInsurance && (
                            <div className="bg-emerald-50 rounded-lg p-3 border border-emerald-100">
                                <div className="text-[10px] font-bold text-emerald-700 uppercase tracking-wider">Travel Insurance</div>
                                <div className="text-sm font-bold text-emerald-900 mt-1">SAR {addons.insurancePrice?.toFixed(2)} ✓</div>
                            </div>
                        )}
                    </div>
                </div>
            ) : null}

            {/* ═══ CANCELLATION PROTECTION ═══ */}
            <div className="px-8 pb-4">
                <div className="bg-[#064E3B]/5 rounded-lg p-3 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                        <span className="text-sm">🛡️</span>
                        <span className="text-xs font-bold text-slate-700">
                            {cancellationPlan === 'flex' ? 'Flex Protection' : cancellationPlan === 'free' ? 'Free Cancellation' : 'No Protection'}
                        </span>
                    </div>
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                        cancellationPlan !== 'none' ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-200 text-slate-500'
                    }`}>
                        {cancellationPlan !== 'none' ? 'ACTIVE' : 'NOT INCLUDED'}
                    </span>
                </div>
            </div>

            {/* ═══ QR CODE + BARCODE SECTION ═══ */}
            <div className="px-8 pb-6">
                <div className="border-t-2 border-dashed border-slate-200 pt-5 flex justify-between items-end">
                    <div>
                        <QRPlaceholder value={pnr} />
                        <div className="text-[9px] text-slate-400 mt-1 text-center font-mono">{pnr}</div>
                    </div>
                    <div className="text-right max-w-[300px]">
                        <div className="text-[10px] text-slate-400 font-bold uppercase tracking-wider mb-1">Total Amount Paid</div>
                        <div className="text-2xl font-black text-slate-900">{totalPrice}</div>
                        {commissionBreakdown && (
                            <div className="mt-2 pt-2 border-t border-slate-200 text-[9px] text-left">
                                <div className="text-slate-400 font-bold mb-1 uppercase tracking-wider">Service Fees</div>
                                <div className="flex justify-between"><span className="text-slate-500">Base Fare</span><span>${commissionBreakdown.basePrice.toFixed(2)}</span></div>
                                {commissionBreakdown.flatMarkup > 0 && <div className="flex justify-between"><span className="text-slate-500">Service Fee</span><span>+${commissionBreakdown.flatMarkup.toFixed(2)}</span></div>}
                                {commissionBreakdown.routeMarkup > 0 && <div className="flex justify-between"><span className="text-slate-500">Route Surcharge</span><span>+${commissionBreakdown.routeMarkup.toFixed(2)}</span></div>}
                                {commissionBreakdown.carrierMarkup > 0 && <div className="flex justify-between"><span className="text-slate-500">Carrier Fee</span><span>+${commissionBreakdown.carrierMarkup.toFixed(2)}</span></div>}
                                {commissionBreakdown.externalFee > 0 && <div className="flex justify-between"><span className="text-slate-500">Processing Fee</span><span>+${commissionBreakdown.externalFee.toFixed(2)}</span></div>}
                                <div className="flex justify-between border-t border-slate-100 pt-1 mt-1 font-bold text-slate-800">
                                    <span>Total Paid</span><span>{totalPrice}</span>
                                </div>
                            </div>
                        )}
                        <div className="text-[10px] text-slate-400 mt-2">
                            via {paymentMethod.toUpperCase()} • Order: {orderId}
                        </div>
                    </div>
                </div>
            </div>

            {/* ═══ FOOTER ═══ */}
            <div className="bg-slate-50 border-t border-slate-200 px-8 py-5 text-[10px] text-slate-500">
                <h4 className="font-bold text-slate-700 text-xs mb-2">Important Information</h4>
                <ul className="list-disc pl-4 space-y-1 mb-3">
                    <li>Please carry a valid photo identification (Passport, Driving Licence) for the journey.</li>
                    <li>Report at check-in counter at least 2 hours (domestic) or 3 hours (international) before departure.</li>
                    <li>Check-in counters close 45 minutes prior to scheduled departure time.</li>
                    <li>Baggage allowance is subject to airline policies. Excess baggage charges may apply at the airport.</li>
                    <li>This e-ticket is your proof of purchase. Please present it along with valid ID at check-in.</li>
                </ul>
                <div className="flex justify-between items-end border-t border-slate-200 pt-3">
                    <div>
                        <div className="font-bold text-slate-700 text-xs">Arabia Beyond Travel & Tourism LLC</div>
                        <div>Olaya Towers, King Fahd Road, Riyadh 12214, Saudi Arabia</div>
                        <div>STA Licence: 73104829 | IATA: 71-2 8491 0</div>
                    </div>
                    <div className="text-right">
                        <div>Tel: +966 11 510 0000</div>
                        <div>Email: bookings@arabiabeyond.com</div>
                        <div>www.arabiabeyond.com</div>
                    </div>
                </div>
            </div>
        </div>
    );
});

export default ETicket;
