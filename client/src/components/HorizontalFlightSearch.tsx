import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAppSettings } from '../context/AppSettings';
import AutocompleteInput from './AutocompleteInput';
import CustomDatePicker from './CustomDatePicker';
import { PlaneTakeoff, PlaneLanding, Calendar, Users, Briefcase } from 'lucide-react';

type TripType = 'oneway' | 'roundtrip';

interface Props {
    initialOrigin: string;
    initialDestination: string;
    initialDepart: string;
    initialReturn: string;
    initialAdults: number;
    initialCabin: string;
    onSearchSuccess?: () => void;
}

export default function HorizontalFlightSearch({
    initialOrigin,
    initialDestination,
    initialDepart,
    initialReturn,
    initialAdults,
    initialCabin,
    onSearchSuccess
}: Props) {
    const { t } = useAppSettings();
    const navigate = useNavigate();

    const [tripType, setTripType] = useState<TripType>(initialReturn ? 'roundtrip' : 'oneway');
    const [from, setFrom] = useState(initialOrigin);
    const [to, setTo] = useState(initialDestination);
    const [depart, setDepart] = useState(initialDepart);
    const [ret, setRet] = useState(initialReturn);
    const [adults, setAdults] = useState<number>(initialAdults || 1);
    const [cabin, setCabin] = useState<'ECONOMY' | 'BUSINESS' | 'FIRST'>((initialCabin as any) || 'ECONOMY');

    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        setFrom(initialOrigin);
        setTo(initialDestination);
        setDepart(initialDepart);
        setRet(initialReturn);
        setAdults(initialAdults);
        setCabin((initialCabin as any) || 'ECONOMY');
        setTripType(initialReturn ? 'roundtrip' : 'oneway');
    }, [initialOrigin, initialDestination, initialDepart, initialReturn, initialAdults, initialCabin]);

    async function handleSearch(e: React.FormEvent) {
        e.preventDefault();
        if (!from || !to || !depart) {
            setError('Please fill in from, to, and date.');
            return;
        }

        setLoading(true);
        setError(null);
        try {
            const params = new URLSearchParams({
                origin: from,
                destination: to,
                depart,
                adults: adults.toString(),
                cabin
            });
            if (tripType === 'roundtrip' && ret) {
                params.append('return', ret);
            }
            navigate(`/flights?${params.toString()}`);
            if (onSearchSuccess) onSearchSuccess();
        } catch (err: any) {
            setError(err?.message || 'Search failed');
        } finally {
            setLoading(false);
        }
    }

    return (
        <div className="w-full bg-white border-b border-[#E6DEC8] py-5 shadow-sm">
            <div className="max-w-[1440px] mx-auto px-6 lg:px-10">
                <form onSubmit={handleSearch} className="flex flex-col gap-4">
                    {/* Top Controls */}
                    <div className="flex flex-wrap items-center gap-4 mb-1">
                        <div className="inline-flex bg-[#FAF7F0] border border-[#E6DEC8] rounded-full p-1">
                            {(['oneway', 'roundtrip'] as TripType[]).map((type) => (
                                <button
                                    key={type}
                                    type="button"
                                    onClick={() => setTripType(type)}
                                    className={`px-4 py-1.5 rounded-full text-[11px] font-bold tracking-wide transition-all ${
                                        tripType === type ? 'bg-[#0B4232] text-white shadow-sm' : 'text-[#4F635B] hover:text-[#0F241D]'
                                    }`}
                                >
                                    {type === 'oneway' ? t('oneWay') : t('roundTrip')}
                                </button>
                            ))}
                        </div>
                        <div className="h-4 w-px bg-[#E6DEC8] hidden sm:block" />
                        <div className="flex items-center gap-3">
                            <div className="flex items-center gap-2 group cursor-pointer bg-[#FAF7F0] border border-[#E6DEC8] rounded-full px-4 py-1.5">
                                <Users size={13} className="text-[#0B4232]" />
                                <select
                                    value={adults}
                                    onChange={(e) => setAdults(parseInt(e.target.value))}
                                    className="bg-transparent border-none text-xs font-bold text-[#0F241D] focus:ring-0 cursor-pointer outline-none p-0"
                                >
                                    {[1,2,3,4,5,6,7,8,9].map(n => <option key={n} value={n}>{n} {n > 1 ? 'Passengers' : 'Passenger'}</option>)}
                                </select>
                            </div>
                            <div className="flex items-center gap-2 group cursor-pointer bg-[#FAF7F0] border border-[#E6DEC8] rounded-full px-4 py-1.5">
                                <Briefcase size={13} className="text-[#0B4232]" />
                                <select
                                    value={cabin}
                                    onChange={(e) => setCabin(e.target.value as any)}
                                    className="bg-transparent border-none text-xs font-bold text-[#0F241D] focus:ring-0 cursor-pointer outline-none p-0"
                                >
                                    <option value="ECONOMY">{t('economy')}</option>
                                    <option value="BUSINESS">{t('business')}</option>
                                    <option value="FIRST">{t('first')}</option>
                                </select>
                            </div>
                        </div>
                    </div>

                    {/* Main Input Grid */}
                    <div className="flex flex-col lg:flex-row items-stretch lg:items-center gap-3">
                        <div className="flex-1 grid grid-cols-1 md:grid-cols-4 gap-2.5">
                            {/* FROM */}
                            <div className="bg-[#FAF7F0] rounded-2xl border border-[#E6DEC8] p-3 hover:border-[#C4942E] transition-all">
                                <div className="flex items-center gap-3">
                                    <PlaneTakeoff size={18} className="text-[#0B4232]" />
                                    <div className="flex flex-col flex-1">
                                        <span className="text-[10px] font-extrabold text-[#9C721B] uppercase tracking-wider">From</span>
                                        <AutocompleteInput
                                            value={from}
                                            onChange={setFrom}
                                            placeholder="RUH"
                                            customClasses="bg-transparent border-none p-0 h-auto text-sm font-extrabold text-[#0F241D] focus:ring-0 w-full placeholder:text-[#8E9B95] uppercase"
                                        />
                                    </div>
                                </div>
                            </div>

                            {/* TO */}
                            <div className="bg-[#FAF7F0] rounded-2xl border border-[#E6DEC8] p-3 hover:border-[#C4942E] transition-all">
                                <div className="flex items-center gap-3">
                                    <PlaneLanding size={18} className="text-[#0B4232]" />
                                    <div className="flex flex-col flex-1">
                                        <span className="text-[10px] font-extrabold text-[#9C721B] uppercase tracking-wider">To</span>
                                        <AutocompleteInput
                                            value={to}
                                            onChange={setTo}
                                            placeholder="DXB"
                                            customClasses="bg-transparent border-none p-0 h-auto text-sm font-extrabold text-[#0F241D] focus:ring-0 w-full placeholder:text-[#8E9B95] uppercase"
                                        />
                                    </div>
                                </div>
                            </div>

                            {/* DEPART */}
                            <div className="bg-[#FAF7F0] rounded-2xl border border-[#E6DEC8] p-3 hover:border-[#C4942E] transition-all">
                                <div className="flex items-center gap-3">
                                    <Calendar size={18} className="text-[#0B4232]" />
                                    <div className="flex flex-col flex-1">
                                        <span className="text-[10px] font-extrabold text-[#9C721B] uppercase tracking-wider">Departure</span>
                                        <CustomDatePicker
                                            value={depart}
                                            onChange={setDepart}
                                            origin={from}
                                            destination={to}
                                            placeholder="Date"
                                            customClasses="bg-transparent border-none p-0 h-auto text-sm font-extrabold text-[#0F241D] focus:ring-0 w-full cursor-pointer"
                                        />
                                    </div>
                                </div>
                            </div>

                            {/* RETURN */}
                            <div className={`bg-[#FAF7F0] rounded-2xl border border-[#E6DEC8] p-3 hover:border-[#C4942E] transition-all ${tripType === 'oneway' ? 'opacity-45 cursor-not-allowed' : ''}`}>
                                <div className="flex items-center gap-3">
                                    <Calendar size={18} className="text-[#0B4232]" />
                                    <div className="flex flex-col flex-1">
                                        <span className="text-[10px] font-extrabold text-[#9C721B] uppercase tracking-wider">Return</span>
                                        <CustomDatePicker
                                            value={ret}
                                            onChange={setRet}
                                            origin={to}
                                            destination={from}
                                            minDate={depart}
                                            disabled={tripType === 'oneway'}
                                            placeholder="Date"
                                            customClasses="bg-transparent border-none p-0 h-auto text-sm font-extrabold text-[#0F241D] focus:ring-0 w-full cursor-pointer"
                                        />
                                    </div>
                                </div>
                            </div>
                        </div>

                        <button
                            type="submit"
                            disabled={loading}
                            className="bg-[#0B4232] hover:bg-[#083326] text-white font-bold text-xs uppercase tracking-wider px-8 h-[60px] rounded-2xl transition-all shadow-md border border-[#C4942E]/40 shrink-0"
                        >
                            {loading ? '...' : 'Update Search'}
                        </button>
                    </div>

                    {error && <div className="text-rose-600 text-xs font-bold">{error}</div>}
                </form>
            </div>
        </div>
    );
}
