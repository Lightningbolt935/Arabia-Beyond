// ──────────────────────────────────────────────────────────────
// HotelRecommendations.tsx
// ──────────────────────────────────────────────────────────────
// Post-ticketing hotel recommendation orchestrator.
// Automatically fires a Stuba hotel search using the confirmed
// flight's destination and dates. Surfaces the top 3 results
// inline on PaymentSuccessPage.
//
// GRACEFUL DEGRADATION:
//   - Returns null (renders nothing) on any error
//   - Returns null if destination is empty
//   - Returns null if Stuba returns 0 results
//   - Never shows an error banner to the user
// ──────────────────────────────────────────────────────────────

import { useEffect, useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { searchAmadeusHotels } from '../services/api';

// ─── Types ────────────────────────────────────────────────────

interface Hotel {
    id?: string;
    name: string;
    location?: string;
    address?: string;
    rating?: number;
    price?: number;
    currency?: string;
    image?: string;
    amenities?: string[];
    description?: string;
}

interface Props {
    destination: string;   // e.g. "DXB", "Dubai", "London"
    checkIn: string;       // ISO date "YYYY-MM-DD"
    checkOut: string;      // ISO date "YYYY-MM-DD"
    adults: number;        // number of passengers
    passengerName?: string;
    contactEmail?: string;
}

// ─── Smart score (matches HotelsPage algorithm) ───────────────

function getSmartScore(h: Hotel): number {
    const rating = Number(h.rating) || 0;
    const price = Number(h.price) || 500;
    const amenityCount = h.amenities?.length || 0;
    const priceScore = Math.max(0, 1 - price / 2000);
    const amenityScore = Math.min(amenityCount / 10, 1);
    return (rating / 5) * 0.45 + priceScore * 0.35 + amenityScore * 0.15;
}

// ─── Star rating component ────────────────────────────────────

function Stars({ rating }: { rating: number }) {
    return (
        <div className="flex items-center gap-0.5">
            {[1, 2, 3, 4, 5].map(i => (
                <svg key={i} className={`w-3 h-3 ${i <= rating ? 'text-amber-400' : 'text-slate-200'}`}
                    fill="currentColor" viewBox="0 0 20 20">
                    <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                </svg>
            ))}
        </div>
    );
}

// ─── Skeleton card ────────────────────────────────────────────

function SkeletonCard() {
    return (
        <div className="bg-white border border-[#E6DEC8] rounded-2xl overflow-hidden animate-pulse">
            <div className="h-40 bg-[#EFE9DB]" />
            <div className="p-4 space-y-3">
                <div className="h-4 bg-[#E6DEC8] rounded-full w-3/4" />
                <div className="h-3 bg-[#EFE9DB] rounded-full w-1/2" />
                <div className="flex gap-2 pt-1">
                    <div className="h-5 bg-[#EFE9DB] rounded-full w-16" />
                    <div className="h-5 bg-[#EFE9DB] rounded-full w-20" />
                </div>
                <div className="flex items-center justify-between pt-2">
                    <div className="h-6 bg-[#EFE9DB] rounded-full w-20" />
                    <div className="h-8 bg-[#E6D19C]/50 rounded-xl w-28" />
                </div>
            </div>
        </div>
    );
}

// ─── Single hotel card ────────────────────────────────────────

function HotelCard({ hotel, onBook }: { hotel: Hotel; onBook: () => void }) {
    const [imgError, setImgError] = useState(false);
    const fallback = 'https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=600&q=80';

    return (
        <div className="bg-white border border-[#E6DEC8] rounded-2xl hover:border-[#C4942E] shadow-sm hover:shadow-md transition-all duration-300 overflow-hidden group flex flex-col">
            {/* Image */}
            <div className="relative h-40 overflow-hidden shrink-0">
                <img
                    src={imgError ? fallback : (hotel.image || fallback)}
                    alt={hotel.name}
                    onError={() => setImgError(true)}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 ease-out"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent" />
                {/* Price badge */}
                {hotel.price && (
                    <div className="absolute bottom-3 left-3 bg-[#0B4232]/95 border border-[#C4942E]/40 rounded-xl px-2.5 py-1 shadow-lg">
                        <span className="text-sm font-black text-white">
                            ${hotel.price}
                        </span>
                        <span className="text-[9px] text-[#D2E2DC] font-bold ml-0.5">/night</span>
                    </div>
                )}
                {/* Star rating badge */}
                {hotel.rating && hotel.rating > 0 && (
                    <div className="absolute top-3 right-3 bg-white/95 backdrop-blur-md border border-[#E6DEC8] rounded-lg px-2 py-1 shadow">
                        <Stars rating={Number(hotel.rating)} />
                    </div>
                )}
            </div>

            {/* Body */}
            <div className="p-4 flex flex-col flex-1 gap-2">
                <h3 className="font-display text-base font-bold text-[#0F241D] leading-tight line-clamp-2">
                    {hotel.name}
                </h3>

                {(hotel.location || hotel.address) && (
                    <p className="text-[11px] text-[#5B6E66] truncate flex items-center gap-1">
                        <svg className="w-3 h-3 shrink-0 text-[#C4942E]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                        </svg>
                        {hotel.address || hotel.location}
                    </p>
                )}

                {/* Amenity tags */}
                {hotel.amenities && hotel.amenities.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 mt-auto pt-1">
                        {hotel.amenities.slice(0, 3).map((a, i) => (
                            <span key={i} className="text-[9px] font-bold text-[#0B4232] bg-[#FAF7F0] border border-[#E6DEC8] px-2 py-0.5 rounded-full uppercase tracking-wide">
                                {a}
                            </span>
                        ))}
                    </div>
                )}

                {/* CTA */}
                <button
                    onClick={onBook}
                    id={`hotel-book-btn-${hotel.id || hotel.name.replace(/\s+/g, '-').toLowerCase()}`}
                    className="mt-2 w-full bg-[#0B4232] hover:bg-[#083326] text-white text-[10px] font-bold uppercase tracking-widest py-2.5 rounded-xl transition-all duration-200 hover:shadow-md active:scale-95 flex items-center justify-center gap-2"
                >
                    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
                    </svg>
                    Book This Hotel
                </button>
            </div>
        </div>
    );
}

// ─── Main component ───────────────────────────────────────────

export default function HotelRecommendations({ destination, checkIn, checkOut, adults, passengerName, contactEmail }: Props) {
    const navigate = useNavigate();
    const [hotels, setHotels] = useState<Hotel[]>([]);
    const [loading, setLoading] = useState(false);
    const hasFetched = useRef(false);

    // Resolve display name for destination code (e.g. "DXB" → "Dubai")
    const IATA_TO_CITY: Record<string, string> = {
        DXB: 'Dubai', RUH: 'Riyadh', JED: 'Jeddah', DMM: 'Dammam', MED: 'Madinah', ULH: 'AlUla',
        LHR: 'London', LGW: 'London', JFK: 'New York', CDG: 'Paris',
        IST: 'Istanbul', AMS: 'Amsterdam', MAN: 'Manchester', LAX: 'Los Angeles',
        SIN: 'Singapore', BOM: 'Mumbai', DEL: 'Delhi', HKG: 'Hong Kong',
        SYD: 'Sydney', FCO: 'Rome', BCN: 'Barcelona', MAD: 'Madrid',
        DXA: 'Dubai', ORD: 'Chicago', SFO: 'San Francisco', MIA: 'Miami',
        BKK: 'Bangkok', KUL: 'Kuala Lumpur', DOH: 'Doha', AUH: 'Abu Dhabi', CAI: 'Cairo',
    };
    const displayCity = IATA_TO_CITY[destination?.toUpperCase()] || destination || '';

    useEffect(() => {
        // Guard: skip if no destination, invalid dates, or already fetched
        if (!destination || !checkIn || !checkOut || hasFetched.current) return;
        const ci = new Date(checkIn);
        const co = new Date(checkOut);
        if (isNaN(ci.getTime()) || isNaN(co.getTime()) || co <= ci) return;

        hasFetched.current = true;
        setLoading(true);

        const searchDest = IATA_TO_CITY[destination.toUpperCase()] || destination;

        searchAmadeusHotels({
            destination: searchDest,
            checkIn,
            checkOut,
            rooms: Math.max(1, Math.ceil(adults / 2)),
        })
            .then((results: Hotel[]) => {
                if (!Array.isArray(results) || results.length === 0) {
                    setLoading(false);
                    return;
                }
                // Sort by smart score, take top 3
                const top3 = [...results]
                    .sort((a, b) => getSmartScore(b) - getSmartScore(a))
                    .slice(0, 3);
                setHotels(top3);
                setLoading(false);
            })
            .catch(() => {
                // Silent failure — section just won't render
                setLoading(false);
            });
    }, [destination, checkIn, checkOut, adults]);

    const handleBook = (hotel: Hotel) => {
        const params = new URLSearchParams({
            city: displayCity || destination,
            checkIn,
            checkOut,
            adults: String(adults),
        });
        if (passengerName) params.set('passengerName', passengerName);
        if (contactEmail) params.set('contactEmail', contactEmail);
        navigate(`/hotels?${params.toString()}`);
    };

    const handleSeeAll = () => {
        const params = new URLSearchParams({
            city: displayCity || destination,
            checkIn,
            checkOut,
            adults: String(adults),
        });
        if (passengerName) params.set('passengerName', passengerName);
        if (contactEmail) params.set('contactEmail', contactEmail);
        navigate(`/hotels?${params.toString()}`);
    };

    // Skeleton state
    if (loading) {
        return (
            <div className="space-y-4">
                <div className="flex items-center justify-between">
                    <div className="h-5 bg-[#E6DEC8] rounded-full w-56 animate-pulse" />
                    <div className="h-4 bg-[#E6DEC8] rounded-full w-28 animate-pulse" />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <SkeletonCard />
                    <SkeletonCard />
                    <SkeletonCard />
                </div>
            </div>
        );
    }

    // No results → render nothing
    if (hotels.length === 0) return null;

    return (
        <div className="space-y-4">
            {/* Section Header */}
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                    <div className="w-9 h-9 bg-[#FAF2DE] border border-[#E6D19C] rounded-xl flex items-center justify-center">
                        <span className="text-base">🏨</span>
                    </div>
                    <div>
                        <h3 className="font-display text-lg font-bold text-[#0F241D]">
                            Hotels in {displayCity || destination}
                        </h3>
                        <p className="text-[11px] text-[#5B6E66] font-medium">
                            {checkIn} → {checkOut} · {adults} guest{adults !== 1 ? 's' : ''}
                        </p>
                    </div>
                </div>
                <button
                    id="hotel-see-all-btn"
                    onClick={handleSeeAll}
                    className="text-xs font-bold text-[#0B4232] flex items-center gap-1 hover:gap-2 transition-all group"
                >
                    View All
                    <svg className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M9 5l7 7-7 7" />
                    </svg>
                </button>
            </div>

            {/* Divider with gradient */}
            <div className="h-px bg-gradient-to-r from-[#C4942E]/40 via-[#E6DEC8] to-transparent" />

            {/* Hotel Cards Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                {hotels.map((hotel, idx) => (
                    <HotelCard
                        key={hotel.id || idx}
                        hotel={hotel}
                        onBook={() => handleBook(hotel)}
                    />
                ))}
            </div>

            {/* Footer nudge */}
            <p className="text-[11px] text-center text-[#6E7F78] font-medium pt-1">
                Live hotel rates matched to your arrival window
            </p>
        </div>
    );
}
