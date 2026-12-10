import { useAppSettings } from '../context/AppSettings';
import { useNavigate } from 'react-router-dom';

const SIGNATURE_FARES = [
    {
        route: 'RUH → DXB',
        originCity: 'Riyadh',
        destination: 'Dubai International',
        code: 'DXB',
        origin: 'RUH',
        image: 'https://images.unsplash.com/photo-1512453979798-5ea266f8880c?auto=format&fit=crop&q=80&w=900',
        cabin: 'First & Business Available',
        dates: 'Daily Non-Stop • 1h 55m',
        basePriceGbp: 145,
        airline: 'Saudia · Emirates',
    },
    {
        route: 'JED → LHR',
        originCity: 'Jeddah',
        destination: 'London Heathrow',
        code: 'LHR',
        origin: 'JED',
        image: 'https://images.unsplash.com/photo-1513635269975-59663e0ac1ad?auto=format&fit=crop&q=80&w=900',
        cabin: 'Dreamliner Non-Stop',
        dates: 'Tue – Sun • 6h 40m',
        basePriceGbp: 315,
        airline: 'Saudia · British Airways',
    },
    {
        route: 'RUH → IST',
        originCity: 'Riyadh',
        destination: 'Istanbul Airport',
        code: 'IST',
        origin: 'RUH',
        image: 'https://images.unsplash.com/photo-1524231757912-21f4fe3a7200?auto=format&fit=crop&q=80&w=900',
        cabin: 'Round Trip Special',
        dates: 'Daily • 4h 15m',
        basePriceGbp: 195,
        airline: 'Turkish Airlines · flynas',
    },
    {
        route: 'RUH → CAI',
        originCity: 'Riyadh',
        destination: 'Cairo International',
        code: 'CAI',
        origin: 'RUH',
        image: 'https://images.unsplash.com/photo-1572252009286-268acec5ca0a?auto=format&fit=crop&q=80&w=900',
        cabin: 'Evening Departures',
        dates: 'Multiple Daily • 2h 45m',
        basePriceGbp: 132,
        airline: 'Saudia · EgyptAir',
    },
];

export default function TopDeals() {
    const { t, convertPrice } = useAppSettings();
    const navigate = useNavigate();

    const getFutureDate = (daysAhead: number) => {
        const d = new Date();
        d.setDate(d.getDate() + daysAhead);
        return d.toISOString().split('T')[0];
    };

    const handleSelectDeal = (origin: string, code: string) => {
        navigate(`/flights?origin=${origin}&destination=${code}&depart=${getFutureDate(21)}&adults=1&cabin=ECONOMY`);
    };

    return (
        <section className="py-20 bg-white relative border-t border-[#E6DEC8]">
            <div className="max-w-[1440px] mx-auto px-6 lg:px-10 relative z-10">
                <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-6 mb-10">
                    <div>
                        <div className="flex items-center gap-3 mb-3">
                            <span className="h-px w-10 bg-[#C4942E]" />
                            <span className="text-[11px] font-extrabold uppercase tracking-[0.28em] text-[#9C721B]">
                                Popular Routes
                            </span>
                        </div>
                        <h2 className="text-4xl md:text-5xl font-display font-bold text-[#0F241D] mb-2">
                            {t('topDeals')}
                        </h2>
                        <p className="text-[#4F635B] text-base">Round-trip and one-way airfares from Riyadh, Jeddah &amp; Dammam in SAR.</p>
                    </div>
                    <button
                        onClick={() => navigate('/multicity')}
                        className="text-xs font-bold uppercase tracking-wider text-[#0B4232] bg-[#FAF7F0] border border-[#E6DEC8] hover:bg-[#0B4232] hover:text-white px-6 py-3 rounded-full transition-all"
                    >
                        Build Multi-City Trip →
                    </button>
                </div>

                {/* Horizontal Fare Strip Cards */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {SIGNATURE_FARES.map((deal) => (
                        <div
                            key={deal.route}
                            onClick={() => handleSelectDeal(deal.origin, deal.code)}
                            className="group bg-[#FAF7F0] hover:bg-white border border-[#E6DEC8] hover:border-[#C4942E] rounded-3xl overflow-hidden cursor-pointer transition-all duration-300 hover:-translate-y-1 shadow-[0_8px_24px_rgba(11,66,50,0.05)] flex flex-col sm:flex-row"
                        >
                            {/* Thumb */}
                            <div className="sm:w-52 h-48 sm:h-auto relative overflow-hidden shrink-0">
                                <img
                                    src={deal.image}
                                    alt={deal.destination}
                                    className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
                                />
                                <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-transparent" />
                                <div className="absolute bottom-3 left-4">
                                    <span className="text-xs font-extrabold tracking-wider text-white bg-[#0B4232]/90 border border-[#C4942E]/50 px-3 py-1 rounded-full">
                                        {deal.route}
                                    </span>
                                </div>
                            </div>

                            {/* Strip Body */}
                            <div className="flex-1 p-6 flex flex-col justify-between">
                                <div>
                                    <div className="flex items-center justify-between gap-2 mb-2">
                                        <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#9C721B]">
                                            {deal.cabin}
                                        </span>
                                        <span className="text-[11px] font-semibold text-[#5B6E66]">
                                            {deal.dates}
                                        </span>
                                    </div>
                                    <h3 className="font-display text-2xl font-bold text-[#0F241D] group-hover:text-[#0B4232] transition-colors">
                                        {deal.originCity} to {deal.destination}
                                    </h3>
                                    <p className="text-xs text-[#5B6E66] mt-1">{deal.airline}</p>
                                </div>

                                <div className="mt-5 pt-4 border-t border-dashed border-[#DFD5BE] flex items-end justify-between">
                                    <div>
                                        <span className="text-[10px] uppercase tracking-wider text-[#6E7F78] block font-semibold">Starting From</span>
                                        <span className="text-2xl md:text-3xl font-extrabold text-[#0B4232] tracking-tight">
                                            {convertPrice(deal.basePriceGbp, 'GBP')}
                                        </span>
                                    </div>
                                    <span className="text-xs font-bold px-4 py-2 rounded-full bg-white text-[#0B4232] border border-[#E6DEC8] group-hover:bg-[#0B4232] group-hover:text-white transition-all">
                                        See Fares →
                                    </span>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </section>
    );
}
