import React, { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { searchAmadeusHotels } from '../services/api';
import { useAppSettings } from '../context/AppSettings';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import CustomDatePicker from '../components/CustomDatePicker';
import AutocompleteInput from '../components/AutocompleteInput';
import { useEffect } from 'react';

type SortMode = 'price' | 'rating' | 'name' | 'smart';

interface HotelResult {
    name: string;
    hotelId?: string;
    chainCode?: string;
    city?: string;
    address?: string;
    rating?: number | string;
    price?: string;
    currency?: string;
    roomType?: string;
    location?: string;
    image?: string;
    description?: string;
    amenities?: string[];
    hotel?: any;
    available?: boolean;
}

function getSmartScore(h: HotelResult): number {
    const rating = Number(h.rating) || 0;
    const price = parseFloat(h.price || '500');
    const amenityCount = (h.amenities?.length || 0);
    const hasChain = h.chainCode ? 1 : 0;

    const priceScore = Math.max(0, 1 - price / 2000);
    const amenityScore = Math.min(amenityCount / 10, 1);

    return (rating / 5) * 0.45 + priceScore * 0.35 + amenityScore * 0.15 + hasChain * 0.05;
}

function sortHotels(results: HotelResult[], mode: SortMode): HotelResult[] {
    const s = [...results];
    switch (mode) {
        case 'smart':  return s.sort((a, b) => getSmartScore(b) - getSmartScore(a));
        case 'price':  return s.sort((a, b) => parseFloat(a.price || '999999') - parseFloat(b.price || '999999'));
        case 'rating': return s.sort((a, b) => (Number(b.rating) || 0) - (Number(a.rating) || 0));
        case 'name':   return s.sort((a, b) => (a.name || '').localeCompare(b.name || ''));
        default: return s;
    }
}

function StarRating({ rating }: { rating: number }) {
    return (
        <div className="flex items-center gap-0.5">
            {[1, 2, 3, 4, 5].map(i => (
                <svg
                    key={i}
                    className={`w-3.5 h-3.5 ${i <= rating ? 'text-[#C4942E]' : 'text-[#E6DEC8]'}`}
                    fill="currentColor"
                    viewBox="0 0 20 20"
                >
                    <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                </svg>
            ))}
        </div>
    );
}

function HotelCard({ hotel, convertPrice }: { hotel: HotelResult; convertPrice: (p: string, c: string) => string }) {
    const imageUrl = hotel.image || `https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&q=80&w=600&h=400`;
    const rating = Number(hotel.rating) || 0;
    const hotelName = hotel.name || hotel.hotel?.name || 'Hotel';
    const cityName = hotel.city || hotel.location || hotel.hotel?.address?.cityName || '';
    const address = hotel.address || hotel.hotel?.address?.lines?.join(', ') || '';

    return (
        <div className="flex flex-col w-full group mb-6 transition-all duration-300 rounded-3xl bg-white border border-[#E6DEC8] hover:border-[#C4942E] shadow-sm hover:shadow-xl overflow-hidden cursor-pointer">
            <div className="flex flex-col md:flex-row">
                <div className="md:w-[300px] h-64 md:h-auto relative overflow-hidden shrink-0">
                    <img
                        src={imageUrl}
                        alt={hotelName}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700 ease-out"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
                    {hotel.chainCode && (
                        <div className="absolute top-4 left-4 bg-white/95 backdrop-blur-md border border-[#E6DEC8] text-[10px] font-extrabold text-[#0B4232] uppercase tracking-wider px-3 py-1 rounded-full shadow-sm">
                            {hotel.chainCode}
                        </div>
                    )}
                </div>

                <div className="flex-1 p-6 md:p-8 flex flex-col justify-between min-w-0">
                    <div>
                        <div className="flex items-start justify-between gap-4 mb-2">
                            <div className="min-w-0">
                                <h3 className="font-display text-2xl md:text-3xl font-bold text-[#0F241D] truncate tracking-tight group-hover:text-[#0B4232] transition-colors">
                                    {hotelName}
                                </h3>
                                <div className="flex items-center gap-3 mt-2">
                                    {rating > 0 && <StarRating rating={rating} />}
                                    {cityName && (
                                        <span className="text-[11px] font-bold text-[#9C721B] uppercase tracking-wider flex items-center gap-1">
                                            · {cityName}
                                        </span>
                                    )}
                                </div>
                            </div>
                        </div>

                        {address && (
                            <p className="text-xs font-medium text-[#5B6E66] mb-5 truncate">{address}</p>
                        )}

                        <div className="flex flex-wrap gap-2 mb-4">
                            {hotel.roomType && hotel.roomType !== 'Standard Room' && (
                                <span className="text-[10px] font-bold text-[#0B4232] bg-[#FAF7F0] border border-[#E6DEC8] px-3 py-1 rounded-full uppercase tracking-wider">
                                    {hotel.roomType}
                                </span>
                            )}
                            {hotel.amenities && hotel.amenities.length > 0 ? (
                                hotel.amenities.slice(0, 3).map((amenity, i) => (
                                    <span key={i} className="text-[10px] font-bold text-[#4F635B] bg-[#FAF7F0] border border-[#E6DEC8] px-3 py-1 rounded-full uppercase tracking-wider">
                                        {amenity}
                                    </span>
                                ))
                            ) : (
                                <>
                                    <span className="text-[10px] font-bold text-[#4F635B] bg-[#FAF7F0] border border-[#E6DEC8] px-3 py-1 rounded-full uppercase tracking-wider">
                                        Free Cancellation
                                    </span>
                                    <span className="text-[10px] font-bold text-[#8F6514] bg-[#FAF2DE] border border-[#E6D19C] px-3 py-1 rounded-full uppercase tracking-wider">
                                        Breakfast Included
                                    </span>
                                </>
                            )}
                        </div>
                    </div>

                    <div className="flex items-end justify-between mt-4 pt-6 border-t border-[#EFE9DB]">
                        <div>
                            {hotel.price ? (
                                <>
                                    <div className="font-display text-3xl font-bold text-[#0B4232] tracking-tight leading-none">
                                        {convertPrice(hotel.price, hotel.currency || 'GBP')}
                                    </div>
                                    <div className="text-[10px] font-bold text-[#5B6E66] uppercase tracking-wider mt-1.5">
                                        Per Night · Taxes Included
                                    </div>
                                </>
                            ) : (
                                <div className="text-sm font-black text-[#9C721B] uppercase tracking-wider">Rate On Request</div>
                            )}
                        </div>
                        <button className="bg-[#0B4232] hover:bg-[#083326] text-white font-bold text-xs uppercase tracking-wider px-8 py-3.5 rounded-2xl shadow-md transition-all hover:-translate-y-0.5 active:scale-95">
                            Select Room
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}

export default function HotelsPage() {
    const { convertPrice, language } = useAppSettings();
    const [searchParams, setSearchParams] = useSearchParams();

    const [city, setCity] = useState(searchParams.get('city') || '');
    const [checkIn, setCheckIn] = useState(searchParams.get('checkIn') || '');
    const [checkOut, setCheckOut] = useState(searchParams.get('checkOut') || '');
    const [adults, setAdults] = useState(parseInt(searchParams.get('adults') || '2', 10));
    const [hotelNameFilter, setHotelNameFilter] = useState(searchParams.get('hotelName') || '');
    const passengerFromUrl = searchParams.get('passengerName') || '';
    const emailFromUrl = searchParams.get('contactEmail') || '';

    const [page, setPage] = useState(parseInt(searchParams.get('page') || '1', 10));
    const [totalPages, setTotalPages] = useState(1);
    const [totalHotels, setTotalHotels] = useState(0);
    const [loading, setLoading] = useState(false);
    const [results, setResults] = useState<HotelResult[]>([]);
    const [error, setError] = useState<string | null>(null);
    const [sortMode, setSortMode] = useState<SortMode>('smart');
    const [hasSearched, setHasSearched] = useState(false);
    const [showModifySearch, setShowModifySearch] = useState(false);

    const [filterRating, setFilterRating] = useState<number[]>([]);
    const [filterPrice, setFilterPrice] = useState<number>(500);

    useEffect(() => {
        if (searchParams.get('city') && searchParams.get('checkIn') && searchParams.get('checkOut')) {
            handleSearch();
        }
    }, []);

    async function handleSearch(e?: React.FormEvent, targetPage: number = 1) {
        if (e) e.preventDefault();
        if (!city || !checkIn || !checkOut) {
            setError('Please fill in destination, check-in, and check-out dates.');
            return;
        }

        setLoading(true);
        setError(null);
        setResults([]);
        setHasSearched(true);
        setShowModifySearch(false);

        setPage(targetPage);
        setSearchParams({ city, checkIn, checkOut, adults: String(adults), page: String(targetPage), ...(hotelNameFilter ? { hotelName: hotelNameFilter } : {}) });

        try {
            const res = await searchAmadeusHotels({
                destination: city,
                checkIn: checkIn,
                checkOut: checkOut,
                rooms: Math.ceil(adults / 2),
                adults: adults,
                page: targetPage,
                hotelName: hotelNameFilter
            });
            const data = res?.data || [];
            setResults(Array.isArray(data) ? data : []);
            setTotalHotels(res?.total || 0);
            setTotalPages(Math.ceil((res?.total || 0) / 15) || 1);
        } catch (err: any) {
            setError(err?.response?.data?.details || err?.message || 'Hotel search failed. Please try again.');
        } finally {
            setLoading(false);
        }
    }

    const filteredResults = results.filter(h => {
        if (filterRating.length > 0 && h.rating && !filterRating.includes(Number(h.rating))) return false;
        if (h.price && parseFloat(h.price) > filterPrice) return false;
        return true;
    });

    const sortedResults = sortHotels(filteredResults, sortMode);

    return (
        <div className={`min-h-screen bg-[#FAF7F0] font-sans text-[#0F241D] relative overflow-x-hidden ${language === 'ar' ? 'dir-rtl' : ''} pb-28`}>
            <div className="relative z-50">
                <Navbar />
            </div>

            {/* Sticky Command Header */}
            <div className="bg-white/95 text-[#0F241D] py-4 shadow-sm sticky top-0 md:top-20 z-40 backdrop-blur-xl border-b border-[#E6DEC8]">
                <div className="max-w-[1440px] mx-auto px-6 lg:px-12 flex items-center justify-between">
                    <div className="flex items-center gap-6 min-w-0">
                        <div className="flex flex-col min-w-0">
                            <span className="text-[10px] font-extrabold uppercase tracking-[0.2em] text-[#9C721B]">
                                Hotels &amp; Stays
                            </span>
                            <div className="flex items-center gap-3 mt-0.5">
                                <span className="font-display text-2xl md:text-3xl font-bold tracking-tight text-[#0F241D] truncate">
                                    {searchParams.get('city') || city || 'Select Destination'}
                                </span>
                            </div>
                            <div className="flex items-center gap-3 mt-1 text-[11px] font-semibold text-[#5B6E66] uppercase tracking-wider">
                                <span>
                                    {searchParams.get('checkIn') || checkIn} {searchParams.get('checkOut') ? `→ ${searchParams.get('checkOut')}` : (checkOut ? `→ ${checkOut}` : '')}
                                </span>
                                <span className="w-1 h-1 rounded-full bg-[#C4942E]" />
                                <span>{searchParams.get('adults') || adults} Guests</span>
                                {hotelNameFilter && (
                                    <>
                                        <span className="w-1 h-1 rounded-full bg-[#C4942E]" />
                                        <span className="text-[#0B4232] truncate max-w-[160px]">{hotelNameFilter}</span>
                                    </>
                                )}
                            </div>
                        </div>
                    </div>

                    <button
                        onClick={() => setShowModifySearch(!showModifySearch)}
                        className={`px-5 md:px-6 py-2.5 rounded-2xl border transition-all text-xs font-bold uppercase tracking-wider ${
                            showModifySearch
                                ? 'bg-[#0B4232] text-white border-[#0B4232] shadow-sm'
                                : 'bg-[#FAF7F0] hover:bg-[#F3EDE0] border-[#E6DEC8] text-[#0B4232]'
                        }`}
                    >
                        {showModifySearch ? 'Close' : 'Modify Search'}
                    </button>
                </div>

                {showModifySearch && (
                    <div className="border-t border-[#EFE9DB] mt-4 pt-6 pb-2">
                        <div className="max-w-[1440px] mx-auto px-6 lg:px-12">
                            <form onSubmit={handleSearch} className="flex flex-col md:flex-row gap-4 items-end">
                                <div className="flex-1 w-full">
                                    <label className="text-[10px] font-bold text-[#9C721B] uppercase tracking-wider block mb-2">Destination</label>
                                    <AutocompleteInput
                                        value={city}
                                        onChange={setCity}
                                        customClasses="w-full bg-[#FAF7F0] border border-[#E6DEC8] rounded-2xl h-14 px-5 text-[#0F241D] placeholder:text-[#8E9B95] focus:outline-none focus:border-[#0B4232]"
                                        placeholder="City or Airport (e.g., RUH, DXB)"
                                        returnNameInsteadOfIata={false}
                                    />
                                </div>
                                <div className="flex-1 w-full">
                                    <label className="text-[10px] font-bold text-[#9C721B] uppercase tracking-wider block mb-2">Property Name</label>
                                    <input
                                        type="text"
                                        value={hotelNameFilter}
                                        onChange={e => setHotelNameFilter(e.target.value)}
                                        className="w-full bg-[#FAF7F0] border border-[#E6DEC8] rounded-2xl h-14 px-5 text-[#0F241D] placeholder:text-[#8E9B95] focus:outline-none focus:border-[#0B4232]"
                                        placeholder="e.g. Ritz-Carlton, Four Seasons"
                                    />
                                </div>
                                <div className="flex-1 w-full">
                                    <label className="text-[10px] font-bold text-[#9C721B] uppercase tracking-wider block mb-2">Check In</label>
                                    <CustomDatePicker
                                        value={checkIn}
                                        onChange={setCheckIn}
                                        placeholder="Check In"
                                        customClasses="w-full bg-[#FAF7F0] border border-[#E6DEC8] rounded-2xl h-14 px-5 text-[#0F241D] focus:outline-none focus:border-[#0B4232] flex items-center"
                                    />
                                </div>
                                <div className="flex-1 w-full">
                                    <label className="text-[10px] font-bold text-[#9C721B] uppercase tracking-wider block mb-2">Check Out</label>
                                    <CustomDatePicker
                                        value={checkOut}
                                        onChange={setCheckOut}
                                        placeholder="Check Out"
                                        minDate={checkIn}
                                        customClasses="w-full bg-[#FAF7F0] border border-[#E6DEC8] rounded-2xl h-14 px-5 text-[#0F241D] focus:outline-none focus:border-[#0B4232] flex items-center"
                                    />
                                </div>
                                <div className="w-32 shrink-0">
                                    <label className="text-[10px] font-bold text-[#9C721B] uppercase tracking-wider block mb-2">Guests</label>
                                    <input
                                        type="number"
                                        min="1"
                                        value={adults}
                                        onChange={e => setAdults(parseInt(e.target.value) || 1)}
                                        className="w-full bg-[#FAF7F0] border border-[#E6DEC8] rounded-2xl h-14 px-5 text-[#0F241D] focus:outline-none focus:border-[#0B4232]"
                                    />
                                </div>
                                <button
                                    type="submit"
                                    className="h-14 px-8 bg-[#0B4232] hover:bg-[#083326] text-white font-bold uppercase tracking-wider rounded-2xl transition-all shadow-md"
                                >
                                    Search
                                </button>
                            </form>
                        </div>
                    </div>
                )}
            </div>

            <main className="max-w-[1440px] mx-auto px-6 lg:px-12 pt-8 relative z-10">
                {(passengerFromUrl || emailFromUrl) && (
                    <div className="bg-white border border-[#E6DEC8] shadow-sm rounded-2xl p-4 mb-6 flex items-center gap-3">
                        <div className="w-8 h-8 bg-[#EDF5F2] border border-[#C6DED5] rounded-full flex items-center justify-center text-[#0B4232] text-sm font-bold">✓</div>
                        <div className="text-sm text-[#0B4232]">
                            <span className="font-bold">Pre-filled from your flight booking</span>
                            {passengerFromUrl && <span className="text-[#4F635B]"> · Guest: {passengerFromUrl}</span>}
                            {emailFromUrl && <span className="text-[#4F635B]"> · {emailFromUrl}</span>}
                        </div>
                    </div>
                )}

                {loading && (
                    <div className="py-24 flex flex-col items-center justify-center">
                        <svg className="animate-spin h-9 w-9 text-[#0B4232] mb-4" fill="none" viewBox="0 0 24 24">
                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                        </svg>
                        <p className="text-xs font-extrabold uppercase tracking-[0.2em] text-[#0B4232] animate-pulse">
                            Finding Available Hotels...
                        </p>
                    </div>
                )}

                {error && (
                    <div className="bg-white border border-rose-200 shadow-sm rounded-3xl p-10 text-center max-w-lg mx-auto mt-10">
                        <p className="text-xs font-black text-rose-600 uppercase tracking-widest mb-2">Search Unavailable</p>
                        <p className="text-sm text-[#4F635B] mb-6">{error}</p>
                        <button
                            onClick={() => setError(null)}
                            className="px-6 py-2.5 bg-rose-50 border border-rose-200 text-rose-700 font-bold uppercase tracking-wider text-xs rounded-xl hover:bg-rose-100 transition-colors"
                        >
                            Dismiss
                        </button>
                    </div>
                )}

                {!loading && !error && sortedResults.length > 0 && (
                    <div className="flex flex-col lg:flex-row gap-8">
                        <aside className="w-full lg:w-[320px] shrink-0 lg:sticky lg:top-48 self-start">
                            <div className="bg-white border border-[#E6DEC8] shadow-sm rounded-3xl p-7">
                                <h3 className="font-display text-xl font-bold text-[#0F241D] mb-6 border-b border-[#EFE9DB] pb-4">
                                    Filter Hotels
                                </h3>

                                <div className="space-y-8">
                                    <div>
                                        <h4 className="text-[11px] font-extrabold text-[#9C721B] uppercase tracking-wider mb-4">Star Rating</h4>
                                        <div className="space-y-2.5">
                                            {[5, 4, 3].map(s => (
                                                <label key={s} className="flex items-center gap-3 cursor-pointer group">
                                                    <input
                                                        type="checkbox"
                                                        checked={filterRating.includes(s)}
                                                        onChange={(e) => {
                                                            if (e.target.checked) setFilterRating([...filterRating, s]);
                                                            else setFilterRating(filterRating.filter(r => r !== s));
                                                        }}
                                                        className="w-4 h-4 rounded border-[#D4C7A9] bg-white text-[#0B4232] accent-[#0B4232]"
                                                    />
                                                    <StarRating rating={s} />
                                                    <span className="text-xs text-[#5B6E66] ml-auto font-medium">{s} Stars</span>
                                                </label>
                                            ))}
                                        </div>
                                    </div>

                                    <div>
                                        <div className="flex items-center justify-between mb-4">
                                            <h4 className="text-[11px] font-extrabold text-[#9C721B] uppercase tracking-wider">Max Nightly Rate</h4>
                                            <span className="text-xs font-black text-[#0B4232]">{convertPrice(String(filterPrice), 'GBP')}</span>
                                        </div>
                                        <input
                                            type="range"
                                            min="50"
                                            max="2000"
                                            step="50"
                                            value={filterPrice}
                                            onChange={(e) => setFilterPrice(parseInt(e.target.value))}
                                            className="w-full h-1.5 bg-[#E6DEC8] rounded-lg appearance-none cursor-pointer accent-[#0B4232]"
                                        />
                                    </div>
                                </div>
                            </div>
                        </aside>

                        <div className="flex-1 min-w-0">
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6 border-b border-[#E6DEC8] pb-6">
                                <h2 className="font-display text-3xl font-bold text-[#0F241D] tracking-tight">
                                    {totalHotels > 0 ? `${totalHotels} Hotels Found` : `${sortedResults.length} Hotels Found`}
                                </h2>
                                <div className="flex items-center gap-1.5 bg-white border border-[#E6DEC8] rounded-2xl p-1.5 shadow-sm">
                                    {([
                                        { key: 'smart', label: 'Recommended' },
                                        { key: 'price', label: 'Lowest Price' },
                                        { key: 'rating', label: 'Top Rated' },
                                    ]).map(tab => (
                                        <button
                                            key={tab.key}
                                            onClick={() => setSortMode(tab.key as SortMode)}
                                            className={`px-4 py-2 text-xs font-bold rounded-xl transition-all ${
                                                sortMode === tab.key
                                                    ? 'bg-[#0B4232] text-white shadow-sm'
                                                    : 'text-[#4F635B] hover:text-[#0F241D]'
                                            }`}
                                        >
                                            {tab.label}
                                        </button>
                                    ))}
                                </div>
                            </div>

                            <div className="space-y-6">
                                {sortedResults.map((hotel, idx) => (
                                    <HotelCard key={idx} hotel={hotel} convertPrice={convertPrice} />
                                ))}
                            </div>

                            {totalPages > 1 && (
                                <div className="flex items-center justify-between mt-10 border-t border-[#E6DEC8] pt-8">
                                    <button
                                        disabled={page <= 1}
                                        onClick={() => handleSearch(undefined, page - 1)}
                                        className="px-6 py-3 bg-white border border-[#E6DEC8] text-[#0F241D] text-xs font-bold uppercase tracking-wider rounded-xl hover:border-[#0B4232] disabled:opacity-35 disabled:cursor-not-allowed transition-all"
                                    >
                                        Previous
                                    </button>
                                    <span className="text-xs font-bold text-[#5B6E66] uppercase tracking-wider">
                                        Page {page} of {totalPages}
                                    </span>
                                    <button
                                        disabled={page >= totalPages}
                                        onClick={() => handleSearch(undefined, page + 1)}
                                        className="px-6 py-3 bg-[#0B4232] text-white text-xs font-bold uppercase tracking-wider rounded-xl hover:bg-[#083326] disabled:opacity-35 disabled:cursor-not-allowed transition-all"
                                    >
                                        Next Page
                                    </button>
                                </div>
                            )}
                        </div>
                    </div>
                )}

                {!loading && !error && hasSearched && sortedResults.length === 0 && (
                    <div className="bg-white border border-[#E6DEC8] shadow-sm rounded-3xl p-16 text-center max-w-2xl mx-auto mt-12">
                        <div className="w-20 h-20 bg-[#FAF7F0] border border-[#E6DEC8] rounded-full flex items-center justify-center mx-auto mb-6">
                            <span className="text-3xl">🏨</span>
                        </div>
                        <h2 className="font-display text-3xl font-bold text-[#0F241D] mb-3 tracking-tight">No Hotels Found</h2>
                        <p className="text-[#4F635B] mb-8">We could not find available properties for those dates. Try adjusting your search criteria above.</p>
                        <button
                            onClick={() => setShowModifySearch(true)}
                            className="px-8 py-3.5 bg-[#0B4232] text-white rounded-2xl font-bold text-xs uppercase tracking-wider hover:bg-[#083326] transition-colors"
                        >
                            Modify Search
                        </button>
                    </div>
                )}
            </main>

            <div className="mt-20">
                <Footer />
            </div>
        </div>
    );
}
