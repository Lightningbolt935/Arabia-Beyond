import { useState } from 'react';
import { useAppSettings } from '../context/AppSettings';
import { useNavigate } from 'react-router-dom';

type EscapeCategory = 'all' | 'saudi' | 'gulf' | 'global';

const DESTINATIONS = [
    {
        city: 'AlUla',
        subtitle: 'Sandstone Canyons & Heritage Resorts',
        code: 'ULH',
        country: 'Saudi Arabia',
        category: 'saudi' as const,
        image: '/hero-alula-night.jpg',
        basePriceGbp: 118,
        featured: true,
    },
    {
        city: 'The Red Sea',
        subtitle: 'Overwater Villas & Clear Reefs',
        code: 'JED',
        country: 'Saudi Arabia',
        category: 'saudi' as const,
        image: '/hero-redsea-twilight.jpg',
        basePriceGbp: 145,
        featured: false,
    },
    {
        city: 'Riyadh',
        subtitle: 'Diriyah, Blvd World & Skyline Hotels',
        code: 'RUH',
        country: 'Saudi Arabia',
        category: 'saudi' as const,
        image: '/hero-riyadh-dusk.jpg',
        basePriceGbp: 95,
        featured: false,
    },
    {
        city: 'Dubai',
        subtitle: 'Non-Stop Hourly Flights & Beach Resorts',
        code: 'DXB',
        country: 'United Arab Emirates',
        category: 'gulf' as const,
        image: 'https://images.unsplash.com/photo-1512453979798-5ea266f8880c?auto=format&fit=crop&q=80&w=900',
        basePriceGbp: 138,
        featured: false,
    },
    {
        city: 'Istanbul',
        subtitle: 'Bosphorus Suites & Historic Quarters',
        code: 'IST',
        country: 'Turkey',
        category: 'global' as const,
        image: 'https://images.unsplash.com/photo-1524231757912-21f4fe3a7200?auto=format&fit=crop&q=80&w=900',
        basePriceGbp: 189,
        featured: false,
    },
    {
        city: 'London',
        subtitle: 'Direct Connections from Riyadh & Jeddah',
        code: 'LHR',
        country: 'United Kingdom',
        category: 'global' as const,
        image: 'https://images.unsplash.com/photo-1513635269975-59663e0ac1ad?auto=format&fit=crop&q=80&w=900',
        basePriceGbp: 315,
        featured: false,
    },
];

export default function ExploreDestinations() {
    const { t, convertPrice } = useAppSettings();
    const navigate = useNavigate();
    const [activeCategory, setActiveCategory] = useState<EscapeCategory>('all');

    const getFutureDate = (daysAhead: number) => {
        const d = new Date();
        d.setDate(d.getDate() + daysAhead);
        return d.toISOString().split('T')[0];
    };

    const handleExplore = (code: string) => {
        const origin = code === 'RUH' ? 'JED' : 'RUH';
        navigate(`/flights?origin=${origin}&destination=${code}&depart=${getFutureDate(14)}&adults=1&cabin=ECONOMY`);
    };

    const visibleDestinations =
        activeCategory === 'all'
            ? DESTINATIONS
            : DESTINATIONS.filter(d => d.category === activeCategory);

    return (
        <section id="explore-destinations" className="py-20 bg-[#FAF7F0] relative overflow-hidden border-t border-[#E6DEC8]">
            <div className="max-w-[1440px] mx-auto px-6 lg:px-10 relative z-10">

                {/* Section Header + Category Filter Pills */}
                <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10">
                    <div>
                        <div className="flex items-center gap-3 mb-3">
                            <span className="h-px w-10 bg-[#C4942E]" />
                            <span className="text-[11px] font-extrabold uppercase tracking-[0.28em] text-[#9C721B]">
                                Featured Destinations
                            </span>
                        </div>
                        <h2 className="text-4xl md:text-5xl font-display font-bold text-[#0F241D] tracking-tight">
                            {t('exploreDestinations')}
                        </h2>
                        <p className="text-[#4F635B] text-base mt-2 max-w-xl">
                            Direct routes and preferred rates across Saudi Arabia, the Gulf, and international cities.
                        </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                        {[
                            { id: 'all', label: 'All' },
                            { id: 'saudi', label: 'Within Saudi' },
                            { id: 'gulf', label: 'Gulf & Middle East' },
                            { id: 'global', label: 'International' },
                        ].map(tab => (
                            <button
                                key={tab.id}
                                onClick={() => setActiveCategory(tab.id as EscapeCategory)}
                                className={`px-5 py-2.5 rounded-full text-xs font-bold tracking-wide transition-all ${
                                    activeCategory === tab.id
                                        ? 'bg-[#0B4232] text-white shadow-sm'
                                        : 'bg-white text-[#374B44] border border-[#E6DEC8] hover:border-[#C4942E]'
                                }`}
                            >
                                {tab.label}
                            </button>
                        ))}
                    </div>
                </div>

                {/* Asymmetric Bento Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5 auto-rows-[250px]">
                    {visibleDestinations.map((dest, idx) => {
                        const isLead = activeCategory === 'all' && idx === 0;
                        const isWide = activeCategory === 'all' && (idx === 1 || idx === 4);
                        return (
                            <div
                                key={dest.city}
                                onClick={() => handleExplore(dest.code)}
                                className={`group relative overflow-hidden cursor-pointer border border-[#E6DEC8] hover:border-[#C4942E] transition-all duration-500 shadow-[0_12px_36px_rgba(11,66,50,0.08)] rounded-3xl ${
                                    isLead
                                        ? 'lg:col-span-2 lg:row-span-2'
                                        : isWide
                                            ? 'lg:col-span-2'
                                            : ''
                                }`}
                            >
                                <img
                                    src={dest.image}
                                    alt={dest.city}
                                    className="absolute inset-0 w-full h-full object-cover transition-transform duration-1000 group-hover:scale-105"
                                />
                                <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-black/10 group-hover:from-black/80 transition-all" />

                                <div className="relative h-full p-6 flex flex-col justify-between z-10">
                                    <div className="flex items-center justify-between gap-2">
                                        <span className="px-3.5 py-1 bg-white/90 backdrop-blur-md rounded-full text-[#0B4232] text-[10px] font-extrabold uppercase tracking-wider shadow-sm">
                                            {dest.code} · {dest.country}
                                        </span>
                                        <span className="px-3.5 py-1 bg-[#0B4232] text-white border border-[#C4942E]/50 rounded-full text-xs font-extrabold shadow-md">
                                            From {convertPrice(dest.basePriceGbp, 'GBP')}
                                        </span>
                                    </div>

                                    <div className="transform transition-transform duration-300 group-hover:-translate-y-1">
                                        <h3 className={`font-display font-bold text-white leading-tight ${isLead ? 'text-4xl md:text-5xl' : 'text-2xl md:text-3xl'}`}>
                                            {dest.city}
                                        </h3>
                                        <p className="text-xs text-white/85 mt-1 font-medium">{dest.subtitle}</p>
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>
        </section>
    );
}
