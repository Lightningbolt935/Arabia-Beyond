import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAppSettings } from '../context/AppSettings';
import AutocompleteInput from '../components/AutocompleteInput';
import CustomDatePicker from '../components/CustomDatePicker';
import Navbar from '../components/Navbar';
import { Plus, X, Search, Calendar, Navigation, Users, ChevronDown, Award } from 'lucide-react';

export default function MulticityPage() {
    const { t, language } = useAppSettings();
    const navigate = useNavigate();

    // Form state
    const [legs, setLegs] = useState([
        { id: 1, origin: '', destination: '', date: '' },
        { id: 2, origin: '', destination: '', date: '' }
    ]);
    const [adultsCabin, setAdultsCabin] = useState('1 Adult, Economy');
    const [airlines, setAirlines] = useState('All Airlines');

    const BACKGROUND_IMAGE = 'https://images.unsplash.com/photo-1436491865332-7a61a109cc05?auto=format&fit=crop&q=90&w=2560';


    const handleAddLeg = () => {
        if (legs.length < 5) {
            setLegs([...legs, { id: legs.length + 1, origin: '', destination: '', date: '' }]);
        }
    };

    const handleRemoveLeg = (indexToRemove: number) => {
        if (legs.length > 2 && indexToRemove >= 2) {
            setLegs(legs.filter((_, idx) => idx !== indexToRemove));
        }
    };

    const handleUpdateLeg = (index: number, field: string, value: string) => {
        const newLegs = [...legs];
        newLegs[index] = { ...newLegs[index], [field]: value };

        // Auto-fill feature: If updating destination, auto-fill next leg's origin
        if (field === 'destination' && index < newLegs.length - 1) {
            newLegs[index + 1] = { ...newLegs[index + 1], origin: value };
        }

        setLegs(newLegs);
    };

    const handleSearch = (e: React.FormEvent) => {
        e.preventDefault();

        // Validate that at least the first two legs have all fields
        const validLegs = legs.filter(leg => leg.origin && leg.destination && leg.date);
        if (validLegs.length < 2) {
            return;
        }

        // Parse adults and cabin from the adultsCabin select value
        const adultsMatch = adultsCabin.match(/^(\d+)/);
        const adultsCount = adultsMatch ? parseInt(adultsMatch[1]) : 1;
        const cabin = adultsCabin.toLowerCase().includes('business')
            ? 'BUSINESS'
            : adultsCabin.toLowerCase().includes('first')
                ? 'FIRST'
                : 'ECONOMY';

        navigate('/multicity-results', {
            state: {
                legs: validLegs,
                adults: adultsCount,
                cabin,
            }
        });
    };

    return (
        <div className={`min-h-screen bg-[#021A14] arabian-lattice text-[#FBF8F1] flex flex-col ${language === 'ar' ? 'dir-rtl' : ''}`}>

            <Navbar />

            {/* ═══════════════════════════════════════════════════════════════
                HERO SECTION
            ════════════════════════════════════════════════════════════════ */}
            <div
                className="relative py-20 md:py-28 border-b border-[#D4AF37]/20"
                style={{
                    backgroundImage: `url('/hero-riyadh-dusk.jpg')`,
                    backgroundSize: 'cover',
                    backgroundPosition: 'center',
                }}
            >
                <div className="absolute inset-0 bg-gradient-to-b from-[#021A14]/80 via-[#021A14]/75 to-[#021A14] pointer-events-none" />

                <div className="relative max-w-5xl mx-auto px-4 md:px-6 z-10 w-full">
                    {/* Headline */}
                    <div className="text-center mb-10">
                        <p className="text-xs font-bold uppercase tracking-[0.28em] text-[#D4AF37] mb-3">
                            ✦ {t('exploreMultiDest')}
                        </p>
                        <h1 className="font-serif text-5xl md:text-7xl font-bold mb-4 tracking-tight text-[#FBF8F1]">
                            {t('multiCityFlights')}
                        </h1>
                        <p className="font-serif text-lg md:text-xl text-[#F3E5AB]/90 italic max-w-xl mx-auto">
                            {t('craftItinerary')}
                        </p>
                    </div>

                    {/* Search form */}
                    <div className="editorial-glass rounded-3xl p-6 md:p-8 shadow-2xl">
                        <form onSubmit={handleSearch} className="space-y-4">
                            <div className="space-y-4">
                                {legs.map((leg, idx) => (
                                    <div key={leg.id} className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                        {/* Origin */}
                                        <div className="relative group">
                                            <div className="absolute left-4 top-1/2 -translate-y-1/2 text-[#D4AF37] z-10">
                                                <Navigation size={18} />
                                            </div>
                                            <div className="bg-[#021A14]/85 rounded-2xl border border-[#D4AF37]/25 group-focus-within:border-[#D4AF37] transition-all h-16">
                                                <AutocompleteInput
                                                    placeholder={t('flyingFrom')}
                                                    value={leg.origin}
                                                    onChange={(val) => handleUpdateLeg(idx, 'origin', val)}
                                                    customClasses="w-full h-full border-none pl-12 pr-4 bg-transparent text-base font-bold text-[#FBF8F1] placeholder:text-[#C7D6CF]/40 focus:ring-0"
                                                />
                                            </div>
                                        </div>

                                        {/* Destination */}
                                        <div className="relative group">
                                            <div className="absolute left-4 top-1/2 -translate-y-1/2 text-[#D4AF37] z-10">
                                                <Search size={18} />
                                            </div>
                                            <div className="bg-[#021A14]/85 rounded-2xl border border-[#D4AF37]/25 group-focus-within:border-[#D4AF37] transition-all h-16">
                                                <AutocompleteInput
                                                    placeholder={t('goingTo')}
                                                    value={leg.destination}
                                                    onChange={(val) => handleUpdateLeg(idx, 'destination', val)}
                                                    customClasses="w-full h-full border-none pl-12 pr-4 bg-transparent text-base font-bold text-[#FBF8F1] placeholder:text-[#C7D6CF]/40 focus:ring-0"
                                                />
                                            </div>
                                        </div>

                                        {/* Date */}
                                        <div className="relative group">
                                            <div className="bg-[#021A14]/85 rounded-2xl border border-[#D4AF37]/25 group-focus-within:border-[#D4AF37] transition-all flex items-center h-16 px-4">
                                                <CustomDatePicker
                                                    value={leg.date}
                                                    onChange={(val) => handleUpdateLeg(idx, 'date', val)}
                                                    placeholder="Select Date"
                                                    origin={leg.origin}
                                                    destination={leg.destination}
                                                    customClasses="w-full bg-transparent border-none p-0 text-base font-bold text-[#FBF8F1] focus:ring-0 focus:outline-none min-h-0"
                                                />
                                                {legs.length > 2 && idx >= 2 && (
                                                    <button
                                                        type="button"
                                                        onClick={() => handleRemoveLeg(idx)}
                                                        className="ml-3 w-8 h-8 rounded-full bg-rose-500/20 border border-rose-500/35 text-rose-300 hover:bg-rose-500 hover:text-white flex items-center justify-center transition-all shrink-0"
                                                        title="Remove this flight"
                                                    >
                                                        <X size={14} />
                                                    </button>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>

                            {/* Add Button */}
                            <button
                                type="button"
                                onClick={handleAddLeg}
                                disabled={legs.length >= 5}
                                className="w-full py-3 border border-dashed border-[#D4AF37]/35 rounded-2xl text-[#F3E5AB] text-sm font-semibold hover:bg-[#D4AF37]/10 transition-colors flex justify-center items-center gap-2 disabled:opacity-40"
                            >
                                <Plus size={16} /> {t('addAnotherFlight')}
                            </button>

                            {/* Bottom Row */}
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
                                <div className="relative group">
                                    <div className="absolute left-4 top-1/2 -translate-y-1/2 text-[#D4AF37] pointer-events-none">
                                        <Users size={18} />
                                    </div>
                                    <div className="bg-[#021A14]/85 h-16 rounded-2xl border border-[#D4AF37]/25 group-focus-within:border-[#D4AF37] flex items-center pl-12 pr-4 transition-all">
                                        <select
                                            value={adultsCabin}
                                            onChange={(e) => setAdultsCabin(e.target.value)}
                                            className="w-full bg-transparent border-none p-0 text-base text-[#FBF8F1] font-bold focus:ring-0 focus:outline-none appearance-none cursor-pointer"
                                        >
                                            <option className="bg-[#03281E]">1 Adult, Economy</option>
                                            <option className="bg-[#03281E]">2 Adults, Economy</option>
                                            <option className="bg-[#03281E]">1 Adult, Business</option>
                                        </select>
                                        <ChevronDown size={16} className="text-[#D4AF37] ml-2 pointer-events-none" />
                                    </div>
                                </div>

                                <div className="relative group">
                                    <div className="absolute left-4 top-1/2 -translate-y-1/2 text-[#D4AF37] pointer-events-none">
                                        <Award size={18} />
                                    </div>
                                    <div className="bg-[#021A14]/85 h-16 rounded-2xl border border-[#D4AF37]/25 group-focus-within:border-[#D4AF37] flex items-center pl-12 pr-4 transition-all">
                                        <select
                                            value={airlines}
                                            onChange={(e) => setAirlines(e.target.value)}
                                            className="w-full bg-transparent border-none p-0 text-base text-[#FBF8F1] font-bold focus:ring-0 focus:outline-none appearance-none cursor-pointer"
                                        >
                                            <option className="bg-[#03281E]">All Airlines</option>
                                            <option className="bg-[#03281E]">Saudia (SV)</option>
                                            <option className="bg-[#03281E]">Emirates (EK)</option>
                                            <option className="bg-[#03281E]">Qatar Airways (QR)</option>
                                            <option className="bg-[#03281E]">flynas (XY)</option>
                                        </select>
                                        <ChevronDown size={16} className="text-[#D4AF37] ml-2 pointer-events-none" />
                                    </div>
                                </div>

                                <button
                                    type="submit"
                                    className="h-16 bg-[#D4AF37] hover:bg-[#c49b2a] rounded-2xl text-[#021A14] font-black uppercase tracking-widest px-8 shadow-[0_20px_40px_-12px_rgba(212,175,55,0.4)] transition-all hover:scale-[1.02] active:scale-95 flex justify-center items-center gap-3"
                                >
                                    <Search size={20} strokeWidth={3} /> {t('search')}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            </div>

            {/* ═══════════════════════════════════════════════════════════════
                FLY NOW PAY LATER BANNER
            ════════════════════════════════════════════════════════════════ */}
            <div className="pt-12 pb-8">
                <div className="max-w-6xl mx-auto px-4 md:px-6">
                    <div className="editorial-card border-[#D4AF37]/30 rounded-3xl p-6 md:p-10 shadow-2xl flex flex-col md:flex-row items-center justify-between gap-6 overflow-hidden relative group cursor-pointer transition-transform hover:-translate-y-1">
                        <div className="absolute -right-20 -top-20 w-72 h-72 bg-[#D4AF37]/10 rounded-full blur-3xl group-hover:bg-[#D4AF37]/15 transition-colors" />
                        <div className="flex flex-col md:flex-row items-center gap-6 relative z-10 w-full md:w-auto">
                            <div className="flex flex-col text-[#D4AF37] leading-none font-serif text-4xl md:text-5xl italic pr-6 md:border-r border-[#D4AF37]/25 text-center md:text-left">
                                <span>{t('flyNow')}</span>
                                <span>{t('payLater')}</span>
                            </div>
                            <div className="flex flex-col text-center md:text-left">
                                <span className="text-[#FBF8F1] text-lg md:text-xl font-medium tracking-wide">{t('spreadCost')} <span className="text-[#F3E5AB] font-bold">{t('overTime')}</span></span>
                                <span className="text-[#C7D6CF]/75 text-sm mt-1">{t('flexiblePayment')}</span>
                            </div>
                        </div>

                        <div className="relative z-10 h-14 w-14 rounded-full bg-[#D4AF37]/15 border border-[#D4AF37]/35 flex items-center justify-center group-hover:bg-[#D4AF37] group-hover:text-[#021A14] text-[#D4AF37] transition-all shadow-md shrink-0">
                            <span className="text-xl font-bold translate-x-0.5">{`>`}</span>
                        </div>
                    </div>
                </div>
            </div>

            {/* ═══════════════════════════════════════════════════════════════
                EXPERIENCE DUBAI STOPOVER
            ════════════════════════════════════════════════════════════════ */}
            <div className="py-20">
                <div className="max-w-6xl mx-auto px-4 md:px-6">
                    <p className="text-xs font-bold uppercase tracking-[0.25em] text-[#D4AF37] text-center mb-3">{t('exclusivePackages')}</p>
                    <h2 className="font-serif text-4xl md:text-5xl font-bold text-center text-[#FBF8F1] mb-3">{t('experienceDubai')}</h2>
                    <p className="text-base text-center text-[#C7D6CF] mb-14 max-w-3xl mx-auto leading-relaxed">{t('dubaiDesc')}</p>

                    <div className="mb-10 editorial-glass p-6 rounded-3xl">
                        <p className="font-serif font-bold mb-3 text-[#F3E5AB] text-lg">{t('bookDubaiSteps')}</p>
                        <ul className="list-disc pl-5 space-y-2 text-[#C7D6CF] text-sm">
                            <li>{t('dubaiStep1')}</li>
                            <li>{t('dubaiStep2')}</li>
                        </ul>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-16">
                        {[
                            { name: 'Fairmont Palm Jumeirah', rate: 'SAR 1,375', img: 'https://images.unsplash.com/photo-1582719508461-905c673771fd?auto=format&fit=crop&w=800&q=80', stars: 5 },
                            { name: 'Crowne Plaza Deira', rate: 'SAR 695', img: 'https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=800&q=80', stars: 5 },
                            { name: 'Park Regis Kris Kin', rate: 'SAR 590', img: 'https://images.unsplash.com/photo-1571003123894-1f0594d2b5d9?auto=format&fit=crop&w=800&q=80', stars: 5 }
                        ].map(hotel => (
                            <div key={hotel.name} className="editorial-card rounded-3xl overflow-hidden hover:border-[#D4AF37]/50 transition-all duration-300 cursor-pointer group hover:-translate-y-2">
                                <div className="h-56 relative overflow-hidden">
                                    <img src={hotel.img} alt={hotel.name} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700" />
                                    <div className="absolute inset-0 bg-gradient-to-t from-[#021A14]/85 via-transparent to-transparent" />
                                    <div className="absolute top-4 left-4 bg-[#021A14]/90 border border-[#D4AF37]/35 text-[#D4AF37] text-[10px] font-black px-3 py-1.5 rounded-full shadow-md uppercase tracking-wider">
                                        Emirates
                                    </div>
                                </div>
                                <div className="p-6">
                                    <h3 className="font-serif font-bold text-[#FBF8F1] text-2xl mb-1.5 truncate group-hover:text-[#F3E5AB] transition-colors">{hotel.name}</h3>
                                    <div className="flex text-[#D4AF37] text-sm mb-3">
                                        {'★'.repeat(hotel.stars)}
                                    </div>
                                    <p className="text-[10px] uppercase text-[#C7D6CF]/65 font-bold tracking-wider mb-0.5">{t('nightsStay')}</p>
                                    <div className="flex items-baseline gap-1.5">
                                        <span className="text-[#C7D6CF] text-sm font-semibold">{t('fromLabel')}</span>
                                        <span className="font-serif text-2xl font-bold text-[#F3E5AB]">{hotel.rate}</span>
                                        <span className="text-xs text-[#C7D6CF]/70">{t('perPersonLabel')}</span>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                    <p className="text-xs italic text-[#C7D6CF]/65 mb-8 border-b border-[#D4AF37]/15 pb-16">
                        Prices are per person sharing a double/twin room. Inclusions: 24 hrs check-in, Breakfast, meet &amp; greet.
                    </p>
                </div>
            </div>

            {/* ═══════════════════════════════════════════════════════════════
                MULTI CITY STOPOVER HERO BANNER
            ════════════════════════════════════════════════════════════════ */}
            <div className="relative w-full overflow-hidden">
                <div className="max-w-7xl mx-auto px-4 md:px-6 py-8">
                    <div className="relative h-[280px] md:h-[380px] rounded-3xl overflow-hidden shadow-2xl border border-[#D4AF37]/25">
                        <img
                            src="/hero-redsea-twilight.jpg"
                            className="w-full h-full object-cover"
                            alt="Multi-city destinations across Arabia & beyond"
                        />
                        <div className="absolute inset-0 bg-[#021A14]/55" />

                        <div className="absolute inset-0 flex items-center justify-center p-4">
                            <div className="editorial-glass px-10 md:px-14 py-9 text-center rounded-3xl">
                                <div className="w-12 h-1 bg-[#D4AF37] mx-auto mb-4 rounded-full" />
                                <p className="text-[10px] font-black uppercase tracking-[0.3em] text-[#D4AF37] mb-3">{t('yourJourneyYourWay')}</p>
                                <h2 className="font-serif text-4xl md:text-5xl font-bold text-[#FBF8F1] tracking-tight">{t('multiCityFlights')}</h2>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* ═══════════════════════════════════════════════════════════════
                CONTENT SECTIONS
            ════════════════════════════════════════════════════════════════ */}
            <div className="max-w-7xl mx-auto px-4 md:px-6 py-16">
                {/* Book a Stopover Section */}
                <div className="mb-20">
                    <p className="text-xs font-bold uppercase tracking-[0.25em] text-[#D4AF37] mb-3">{t('stopoverItineraries')}</p>
                    <h2 className="font-serif text-3xl md:text-4xl font-bold text-[#FBF8F1] mb-2">{t('bookAStopover')}</h2>
                    <p className="text-base text-[#C7D6CF] mb-4 font-medium max-w-3xl">{t('wantMultipleVacations')}</p>
                    <p className="text-sm italic text-[#C7D6CF]/70 mb-10 font-medium">{t('checkStopoverItineraries')}</p>

                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                        {[
                            ['Riyadh', { name: 'Dubai', highlight: true }, 'Istanbul', 'Riyadh'],
                            ['Jeddah', { name: 'Doha', highlight: true }, 'London', 'Jeddah'],
                            ['Dammam', { name: 'Dubai', highlight: true }, 'Kuala Lumpur', 'Dammam'],
                            ['Riyadh', { name: 'Abu Dhabi', highlight: true }, 'Bangkok', 'Riyadh']
                        ].map((itinerary, i) => (
                            <div key={i} className="editorial-card rounded-3xl p-8 hover:border-[#D4AF37]/50 transition-all duration-300 flex flex-col items-start gap-4 h-full relative group hover:-translate-y-1">
                                <div className="absolute left-[42px] top-[44px] bottom-[44px] w-[2px] border-l-2 border-dashed border-[#D4AF37]/25 z-0 group-hover:border-[#D4AF37]/60 transition-colors" />

                                {itinerary.map((stop, j) => {
                                    const isHighlight = typeof stop === 'object' && stop.highlight;
                                    const stopName = typeof stop === 'string' ? stop : stop.name;
                                    return (
                                        <div key={j} className="flex flex-col w-full relative z-10 hover:translate-x-1 transition-transform">
                                            <div className="flex items-center gap-4">
                                                <div className={`w-6 h-6 rounded-full border-[3px] border-[#D4AF37] bg-[#021A14] flex items-center justify-center shrink-0 shadow-sm ${isHighlight ? 'ring-2 ring-[#D4AF37]/30' : ''}`}>
                                                    <div className={`w-2 h-2 rounded-full ${isHighlight ? 'bg-[#D4AF37]' : 'bg-[#F3E5AB]'}`} />
                                                </div>
                                                <span className={`font-bold ${isHighlight ? 'text-base text-[#F3E5AB]' : 'text-sm text-[#FBF8F1]'}`}>{stopName}</span>
                                            </div>
                                            {j < itinerary.length - 1 && (
                                                <div className="w-6 flex items-center justify-center text-[#D4AF37]/60 shrink-0 my-1 ml-[1px]">
                                                    <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor"><path d="M21 16v-2l-8-5V3.5c0-.83-.67-1.5-1.5-1.5S10 2.67 10 3.5V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5l8 2.5z"/></svg>
                                                </div>
                                            )}
                                        </div>
                                    );
                                })}
                            </div>
                        ))}
                    </div>
                </div>

                {/* Popular stopover cities Section */}
                <div className="mb-20 border-b border-[#D4AF37]/15 pb-16">
                    <h2 className="font-serif text-2xl font-bold text-[#FBF8F1] mb-6">{t('popularStopoverCities')}</h2>
                    <div className="grid grid-cols-2 lg:grid-cols-4 gap-y-4 gap-x-2">
                        {['Abu Dhabi', 'AlUla', 'Bangkok', 'Cairo', 'Doha', 'Dubai', 'Istanbul', 'Jeddah', 'Kuala Lumpur', 'London', 'Maldives', 'New York', 'Paris', 'Riyadh', 'Singapore', 'Tokyo'].map(city => (
                            <a href="#" key={city} onClick={(e) => e.preventDefault()} className="text-sm font-medium text-[#C7D6CF] hover:text-[#D4AF37] transition-colors">✦ {city}</a>
                        ))}
                    </div>
                </div>

                {/* Multi City Flights Section */}
                <div className="mb-20">
                    <div className="w-8 h-1 bg-[#D4AF37] mb-4 rounded-full" />
                    <p className="text-xs font-black uppercase tracking-[0.25em] text-[#D4AF37] mb-3">{t('aroundTheWorld')}</p>
                    <h2 className="font-serif text-3xl md:text-5xl font-bold text-[#FBF8F1] tracking-tight mb-4">{t('multiCityFlights')}</h2>
                    <p className="text-base text-[#C7D6CF] mb-4 font-medium max-w-3xl">{t('multiCityDesc')}</p>
                    <p className="text-sm italic text-[#C7D6CF]/70 mb-10">{t('checkMultiCityItineraries')}</p>

                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                        {[
                            ['Riyadh', 'Dubai', 'Bangkok', 'Bali', 'Singapore', 'Riyadh'],
                            ['Jeddah', 'Cairo', { makeYourOwnWay: true }, 'Alexandria', 'London', 'Jeddah'],
                            ['Dammam', 'Istanbul', { makeYourOwnWay: true }, 'Antalya', 'Paris', 'Dammam'],
                            ['Riyadh', 'Mumbai', 'Kuala Lumpur', 'Langkawi', { makeYourOwnWay: true }, 'Phuket', 'Riyadh']
                        ].map((itinerary, i) => (
                            <div key={i} className="editorial-card rounded-3xl p-8 hover:border-[#D4AF37]/50 transition-all duration-300 flex flex-col items-start gap-5 h-full relative group hover:-translate-y-1">
                                <div className="absolute left-[42px] top-[44px] bottom-[44px] w-[2px] border-l-2 border-dashed border-[#D4AF37]/25 z-0 group-hover:border-[#D4AF37]/60 transition-colors" />

                                {itinerary.map((stop, j) => (
                                    <div key={j} className="flex flex-col w-full relative z-10 hover:translate-x-1 transition-transform">
                                        {typeof stop === 'string' ? (
                                            <div className="flex items-center gap-4">
                                                <div className="w-6 h-6 rounded-full border-[3px] border-[#D4AF37] bg-[#021A14] flex items-center justify-center shrink-0">
                                                    <div className="w-2 h-2 bg-[#F3E5AB] rounded-full" />
                                                </div>
                                                <span className="text-sm font-bold text-[#FBF8F1]">{stop}</span>
                                            </div>
                                        ) : (
                                            <div className="flex items-center gap-4 my-1.5">
                                                <div className="w-6 flex items-center justify-center text-[#D4AF37]/70 shrink-0">
                                                    <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><path d="M13.5 5.5c1.1 0 2-.9 2-2s-.9-2-2-2-2 .9-2 2 .9 2 2 2zM9.8 8.9L7 23h2.1l1.8-8 2.1 2v6h2v-7.5l-2.1-2 .6-3C14.8 12 16.8 13 19 13v-2c-1.9 0-3.5-1-4.3-2.4l-1-1.6c-.4-.6-1-1-1.7-1-.3 0-.5.1-.8.1L6 8.3V13h2V9.6l1.8-.7"/></svg>
                                                </div>
                                                <span className="text-xs italic text-[#C7D6CF]/70 font-medium">{t('makeYourOwnWay')}</span>
                                            </div>
                                        )}
                                        {j < itinerary.length - 1 && typeof itinerary[j + 1] === 'string' && typeof stop === 'string' && (
                                            <div className="w-6 flex items-center justify-center text-[#D4AF37]/50 shrink-0 my-1 ml-[1px]">
                                                <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor"><path d="M21 16v-2l-8-5V3.5c0-.83-.67-1.5-1.5-1.5S10 2.67 10 3.5V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5l8 2.5z"/></svg>
                                            </div>
                                        )}
                                    </div>
                                ))}
                            </div>
                        ))}
                    </div>
                </div>

                {/* One way multi stop Section */}
                <div className="mb-20">
                    <p className="text-xs font-bold uppercase tracking-[0.25em] text-[#D4AF37] mb-3">{t('flexibleRouting')}</p>
                    <h2 className="font-serif text-3xl md:text-4xl font-bold text-[#FBF8F1] mb-3">{t('oneWayMultiStop')}</h2>
                    <p className="text-base text-[#C7D6CF] mb-10 max-w-4xl font-medium">{t('oneWayMultiStopDesc')}</p>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                        {[
                            { title: `${t('stopoverIn')} Dubai`, stops: ['Riyadh', 'Dubai', 'Kuala Lumpur'] },
                            { title: `${t('stopoverIn')} Doha`, stops: ['Jeddah', 'Doha', 'Tokyo'] },
                            { title: `${t('stopoverIn')} Istanbul`, stops: ['Dammam', 'Istanbul', 'London'] },
                            { title: `${t('stopoverIn')} Abu Dhabi`, stops: ['Riyadh', 'Abu Dhabi', 'Maldives'] }
                        ].map((item, i) => (
                            <div key={i} className="editorial-card rounded-3xl overflow-hidden group hover:border-[#D4AF37]/50 transition-all duration-300 hover:-translate-y-1">
                                <div className="bg-gradient-to-r from-[#064E3B] to-[#03281E] border-b border-[#D4AF37]/25 px-6 py-4 font-serif text-lg font-bold text-[#F3E5AB]">
                                    {item.title}
                                </div>
                                <div className="p-8 flex items-center justify-between relative">
                                    <div className="absolute left-[40px] right-[40px] top-[46px] h-[2px] border-t-2 border-dashed border-[#D4AF37]/25 z-0" />
                                    {item.stops.map((city, j) => (
                                        <div key={j} className="flex flex-col items-center gap-3 relative z-10 bg-[#03281E] px-3">
                                            <div className={`w-7 h-7 rounded-full border-[3px] border-[#D4AF37] ${j === 1 ? 'bg-[#D4AF37]' : 'bg-[#021A14]'} flex items-center justify-center shadow-sm`}>
                                                {j !== 1 && <div className="w-2 h-2 bg-[#D4AF37] rounded-full" />}
                                            </div>
                                            <span className={`text-sm ${j === 1 ? 'font-bold text-[#F3E5AB]' : 'text-[#FBF8F1] font-medium'}`}>{city}</span>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        ))}
                    </div>
                </div>

                {/* Open jaw flights Section */}
                <div className="mb-20">
                    <p className="text-xs font-bold uppercase tracking-[0.25em] text-[#D4AF37] mb-3">{t('creativeTicketing')}</p>
                    <h2 className="font-serif text-3xl md:text-4xl font-bold text-[#FBF8F1] mb-3">{t('openJawFlights')}</h2>
                    <p className="text-base text-[#C7D6CF] mb-10 max-w-5xl font-medium">{t('openJawDesc')}</p>

                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                        {[
                            ['Riyadh', 'Istanbul', { makeYourOwnWay: true }, 'Ankara', 'Jeddah'],
                            ['Jeddah', 'London', { makeYourOwnWay: true }, 'Manchester', 'Riyadh'],
                            ['Dammam', 'Kuala Lumpur', { makeYourOwnWay: true }, 'Penang', 'Dammam'],
                            ['Riyadh', 'Zurich', { makeYourOwnWay: true }, 'Geneva', 'Jeddah']
                        ].map((itinerary, i) => (
                            <div key={i} className="editorial-card rounded-3xl p-8 hover:border-[#D4AF37]/50 transition-all duration-300 flex flex-col items-start gap-5 h-full relative group hover:-translate-y-1">
                                <div className="absolute left-[42px] top-[44px] bottom-[44px] w-[2px] border-l-2 border-dashed border-[#D4AF37]/25 z-0 group-hover:border-[#D4AF37]/60 transition-colors" />

                                {itinerary.map((stop, j) => (
                                    <div key={j} className="flex flex-col w-full relative z-10 hover:translate-x-1 transition-transform">
                                        {typeof stop === 'string' ? (
                                            <div className="flex items-center gap-4">
                                                <div className="w-6 h-6 rounded-full border-[3px] border-[#D4AF37] bg-[#021A14] flex items-center justify-center shrink-0">
                                                    <div className="w-2 h-2 bg-[#F3E5AB] rounded-full" />
                                                </div>
                                                <span className="text-sm font-bold text-[#FBF8F1]">{stop}</span>
                                            </div>
                                        ) : (
                                            <div className="flex items-center gap-4 my-1.5">
                                                <div className="w-6 flex items-center justify-center text-[#D4AF37]/70 shrink-0">
                                                    <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><path d="M13.5 5.5c1.1 0 2-.9 2-2s-.9-2-2-2-2 .9-2 2 .9 2 2 2zM9.8 8.9L7 23h2.1l1.8-8 2.1 2v6h2v-7.5l-2.1-2 .6-3C14.8 12 16.8 13 19 13v-2c-1.9 0-3.5-1-4.3-2.4l-1-1.6c-.4-.6-1-1-1.7-1-.3 0-.5.1-.8.1L6 8.3V13h2V9.6l1.8-.7"/></svg>
                                                </div>
                                                <span className="text-xs italic text-[#C7D6CF]/70 font-medium">{t('makeYourOwnWay')}</span>
                                            </div>
                                        )}
                                        {j < itinerary.length - 1 && typeof itinerary[j + 1] === 'string' && typeof stop === 'string' && (
                                            <div className="w-6 flex items-center justify-center text-[#D4AF37]/50 shrink-0 my-1 ml-[1px]">
                                                <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor"><path d="M21 16v-2l-8-5V3.5c0-.83-.67-1.5-1.5-1.5S10 2.67 10 3.5V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5l8 2.5z"/></svg>
                                            </div>
                                        )}
                                    </div>
                                ))}
                            </div>
                        ))}
                    </div>
                </div>
            </div>

            {/* ═══════════════════════════════════════════════════════════════
                AIRLINES FOOTER
            ════════════════════════════════════════════════════════════════ */}
            <div className="pb-24 pt-8 border-t border-[#D4AF37]/15">
                <div className="max-w-6xl mx-auto px-4 md:px-6 pt-12">
                    <div className="text-center mb-12">
                        <p className="text-xs font-bold uppercase tracking-[0.25em] text-[#D4AF37] mb-3">{t('airlinePartners')}</p>
                        <h2 className="font-serif text-3xl md:text-4xl font-bold text-[#FBF8F1]">{t('findMultiCity')}</h2>
                        <p className="text-sm text-[#C7D6CF] font-medium mt-2">{t('topMultiStopAirlines')}</p>
                    </div>

                    {/* Airline Logos */}
                    <div className="flex flex-wrap justify-center gap-4 mb-12">
                        {[
                            { name: 'Saudia', code: 'SV' },
                            { name: 'flynas', code: 'XY' },
                            { name: 'Emirates', code: 'EK' },
                            { name: 'Etihad', code: 'EY' },
                            { name: 'Qatar Airways', code: 'QR' },
                            { name: 'Turkish Airlines', code: 'TK' },
                            { name: 'British Airways', code: 'BA' },
                            { name: 'Oman Air', code: 'WY' },
                            { name: 'Malaysia Airlines', code: 'MH' },
                            { name: 'Singapore Airlines', code: 'SQ' }
                        ].map(airline => (
                            <div key={airline.code} className="bg-white border border-[#D4AF37]/30 px-6 py-3 flex items-center justify-center min-w-[120px] rounded-2xl shadow-md">
                                <img src={`https://images.kiwi.com/airlines/64/${airline.code}.png`} alt={airline.name} className="h-6 object-contain" />
                            </div>
                        ))}
                    </div>

                    <h3 className="font-bold text-[#D4AF37] uppercase tracking-widest text-xs mb-4">{t('andMore')}</h3>
                    <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-y-3 gap-x-4 text-sm text-[#C7D6CF]">
                        {[
                            'Air China', 'Air France', 'Air India', 'American Airlines',
                            'Cathay Pacific', 'China Southern Airlines', 'Delta Airlines', 'Ethiopian Airlines',
                            'Iberia', 'Jet Airways', 'KLM', 'LATAM',
                            'Lufthansa', 'Malaysia Airlines', 'Oman Air', 'Singapore Airlines',
                            'South African Airways', 'SriLankan Airlines', 'Swiss International'
                        ].map(airline => (
                            <div key={airline} className="hover:text-[#D4AF37] cursor-pointer transition-colors">{airline}</div>
                        ))}
                    </div>
                </div>
            </div>
        </div>
    );
}
