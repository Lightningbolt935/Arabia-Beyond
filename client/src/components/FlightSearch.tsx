import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAppSettings } from '../context/AppSettings';
import AutocompleteInput from './AutocompleteInput';
import ImageUploader from './ImageUploader';
import CustomDatePicker from './CustomDatePicker';
import { Camera, PlaneTakeoff, PlaneLanding, Calendar, Users, ArrowRightLeft, Undo2 } from 'lucide-react';

type TripType = 'oneway' | 'roundtrip';

export default function FlightSearch() {
  const { t } = useAppSettings();
  const navigate = useNavigate();
  const [tripType, setTripType] = useState<TripType>('oneway');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [depart, setDepart] = useState('');
  const [ret, setRet] = useState('');
  const [adults, setAdults] = useState(1);
  const [cabin, setCabin] = useState<'ECONOMY' | 'BUSINESS' | 'FIRST'>('ECONOMY');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showVisionModal, setShowVisionModal] = useState(false);

  async function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    if (!from || !to || !depart) {
      setError('Please enter departure airport, destination, and date.');
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const originIata = from;
      const destIata = to;

      const params = new URLSearchParams({
        origin: originIata,
        destination: destIata,
        depart,
        adults: adults.toString(),
        cabin
      });

      if (tripType === 'roundtrip' && ret) {
        params.append('return', ret);
      }

      try {
        const recent = JSON.parse(localStorage.getItem('ab_recent_searches') || '[]');
        const entry = { origin: originIata, destination: destIata, depart, return: tripType === 'roundtrip' ? ret : '', adults };
        const filtered = recent.filter((s: any) => !(s.origin === entry.origin && s.destination === entry.destination && s.depart === entry.depart));
        filtered.unshift(entry);
        localStorage.setItem('ab_recent_searches', JSON.stringify(filtered.slice(0, 8)));
      } catch { /* ignore */ }

      navigate(`/flights?${params.toString()}`);
    } catch (err: any) {
      setError(err?.message || 'Search failed');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="p-1">
      <form onSubmit={handleSearch} className="space-y-4">
        {/* Trip type + Cabin Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-1">
          <div className="inline-flex bg-[#FAF7F0] border border-[#E6DEC8] rounded-full p-1">
            {(['oneway', 'roundtrip'] as TripType[]).map((type) => (
              <button
                key={type}
                type="button"
                onClick={() => setTripType(type)}
                className={`px-4 py-1.5 rounded-full text-[11px] font-bold tracking-wide transition-all ${
                  tripType === type
                    ? 'bg-[#0B4232] text-white shadow-sm'
                    : 'text-[#4F635B] hover:text-[#0F241D]'
                }`}
              >
                {type === 'oneway' ? t('oneWay') : t('roundTrip')}
              </button>
            ))}
          </div>

          <select
            value={cabin}
            onChange={e => setCabin(e.target.value as any)}
            className="bg-[#FAF7F0] border border-[#E6DEC8] rounded-full px-4 py-1.5 text-[#0F241D] font-bold text-xs tracking-wide focus:outline-none focus:border-[#0B4232] cursor-pointer"
          >
            <option value="ECONOMY">{t('economy')}</option>
            <option value="BUSINESS">{t('business')}</option>
            <option value="FIRST">{t('first')}</option>
          </select>
        </div>

        {/* Search Cells Container */}
        <div className="bg-[#FAF7F0] rounded-2xl border border-[#E6DEC8] divide-y divide-[#E6DEC8] relative">

          {/* FROM / TO BLOCK */}
          <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-[#E6DEC8] relative">
            {/* FROM */}
            <div className="p-4 sm:p-5 hover:bg-white/60 transition-all relative rounded-tl-2xl">
              <label className="block text-[10px] font-extrabold text-[#9C721B] uppercase tracking-[0.18em] mb-1.5">{t('from')}</label>
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-[#EDF5F2] border border-[#D4E6DF] flex items-center justify-center text-[#0B4232] shrink-0">
                  <PlaneTakeoff size={17} />
                </div>
                <AutocompleteInput
                  placeholder="Riyadh (RUH)"
                  value={from}
                  onChange={setFrom}
                  customClasses="w-full bg-transparent text-lg sm:text-xl font-extrabold text-[#0F241D] placeholder:text-[#8E9B95] focus:outline-none p-0 h-9 uppercase tracking-tight"
                />
              </div>

              {/* Swap Button */}
              <div className="hidden md:flex absolute -right-4 top-1/2 -translate-y-1/2 z-20">
                <button
                  type="button"
                  onClick={() => {
                    const temp = from;
                    setFrom(to);
                    setTo(temp);
                  }}
                  title="Swap origin and destination"
                  className="w-8 h-8 rounded-full bg-white border border-[#C4942E]/70 shadow-md flex items-center justify-center text-[#0B4232] hover:bg-[#0B4232] hover:text-white transition-all active:rotate-180 duration-500"
                >
                  <ArrowRightLeft size={14} />
                </button>
              </div>
            </div>

            {/* TO */}
            <div className="p-4 sm:p-5 md:pl-7 hover:bg-white/60 transition-all rounded-tr-2xl">
              <label className="block text-[10px] font-extrabold text-[#9C721B] uppercase tracking-[0.18em] mb-1.5">{t('to')}</label>
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-[#EDF5F2] border border-[#D4E6DF] flex items-center justify-center text-[#0B4232] shrink-0">
                  <PlaneLanding size={17} />
                </div>
                <AutocompleteInput
                  placeholder="Dubai (DXB)"
                  value={to}
                  onChange={setTo}
                  alignRight={true}
                  customClasses="w-full bg-transparent text-lg sm:text-xl font-extrabold text-[#0F241D] placeholder:text-[#8E9B95] focus:outline-none p-0 h-9 uppercase tracking-tight"
                />
              </div>
            </div>
          </div>

          {/* DATES + TRAVELLERS */}
          <div className={`grid grid-cols-1 ${tripType === 'roundtrip' ? 'md:grid-cols-3' : 'md:grid-cols-2'} divide-y md:divide-y-0 md:divide-x divide-[#E6DEC8]`}>
            <div className="p-4 sm:p-5 hover:bg-white/60 transition-all">
              <label className="block text-[10px] font-extrabold text-[#9C721B] uppercase tracking-[0.18em] mb-1.5">{t('departure')}</label>
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-[#EDF5F2] border border-[#D4E6DF] flex items-center justify-center text-[#0B4232] shrink-0">
                  <Calendar size={17} />
                </div>
                <CustomDatePicker
                  value={depart}
                  onChange={setDepart}
                  origin={from}
                  destination={to}
                  placeholder="Select date"
                  customClasses="w-full bg-transparent text-base sm:text-lg font-bold text-[#0F241D] focus:outline-none p-0 h-9 cursor-pointer flex items-center"
                />
              </div>
            </div>

            {tripType === 'roundtrip' && (
              <div className="p-4 sm:p-5 hover:bg-white/60 transition-all animate-in fade-in">
                <label className="block text-[10px] font-extrabold text-[#9C721B] uppercase tracking-[0.18em] mb-1.5">{t('return')}</label>
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-[#EDF5F2] border border-[#D4E6DF] flex items-center justify-center text-[#0B4232] shrink-0">
                    <Undo2 size={17} />
                  </div>
                  <CustomDatePicker
                    value={ret}
                    onChange={setRet}
                    origin={to}
                    destination={from}
                    minDate={depart}
                    alignRight={true}
                    placeholder="Select date"
                    customClasses="w-full bg-transparent text-base sm:text-lg font-bold text-[#0F241D] focus:outline-none p-0 h-9 cursor-pointer flex items-center"
                  />
                </div>
              </div>
            )}

            {/* TRAVELLERS */}
            <div className="p-4 sm:p-5 hover:bg-white/60 transition-all">
              <label className="block text-[10px] font-extrabold text-[#9C721B] uppercase tracking-[0.18em] mb-1.5">Passengers</label>
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-[#EDF5F2] border border-[#D4E6DF] flex items-center justify-center text-[#0B4232] shrink-0">
                  <Users size={17} />
                </div>
                <div className="flex items-baseline gap-2 flex-1">
                  <input
                    type="number"
                    min={1}
                    max={9}
                    value={adults}
                    onChange={e => setAdults(Math.max(1, Number(e.target.value) || 1))}
                    className="w-12 bg-transparent text-xl font-extrabold text-[#0F241D] focus:outline-none p-0 h-9"
                  />
                  <span className="text-xs font-bold text-[#4F635B]">Passenger{adults > 1 ? 's' : ''}</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Photo Route Finder */}
        <button
          type="button"
          onClick={() => setShowVisionModal(true)}
          className="w-full bg-[#FAF7F0] hover:bg-[#F3EDE0] border border-[#E6DEC8] hover:border-[#C4942E] rounded-2xl p-3.5 flex items-center gap-3.5 transition-all group"
        >
          <div className="w-9 h-9 rounded-xl bg-[#FAF2DE] border border-[#E6D19C] flex items-center justify-center text-[#9C721B] group-hover:scale-105 transition-transform">
            <Camera size={17} />
          </div>
          <div className="text-left flex-1">
            <div className="text-[10px] font-extrabold tracking-[0.14em] text-[#9C721B] uppercase">Search by Photo</div>
            <div className="text-xs font-semibold text-[#0F241D]">Upload any travel photo to discover matching flights</div>
          </div>
          <span className="text-[11px] font-bold text-[#0B4232] bg-white border border-[#E6DEC8] px-3.5 py-1.5 rounded-full group-hover:bg-[#0B4232] group-hover:text-white transition-colors">
            Upload
          </span>
        </button>

        {/* Primary Search CTA */}
        <button
          type="submit"
          className="w-full bg-[#0B4232] hover:bg-[#083326] text-white py-4 rounded-2xl font-extrabold text-sm tracking-wide shadow-[0_12px_30px_rgba(11,66,50,0.24)] border border-[#C4942E]/40 transition-all hover:-translate-y-0.5 active:scale-[0.98] flex items-center justify-center gap-2.5"
          disabled={loading}
        >
          {loading ? (
            <svg className="animate-spin h-5 w-5 text-white" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" /><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" /></svg>
          ) : (
            <><span>{t('searchNow')}</span><span className="text-[#E8C56E]">→</span></>
          )}
        </button>
      </form>

      {error && (
        <div className="mt-3 text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-2xl px-4 py-2.5 font-semibold">
          {error}
        </div>
      )}

      {/* Photo Finder Modal */}
      {showVisionModal && (
        <ImageUploader
          onClose={() => setShowVisionModal(false)}
          onAnalysisSuccess={(data) => {
            setShowVisionModal(false);
            setTo(data.destination);
            if (data.duration && data.duration > 0) {
              setTripType('roundtrip');
            }
            setTimeout(() => {
              alert(`Destination identified: ${data.destination} (${data.vibe}). Recommended stay: ${data.duration} days.`);
            }, 300);
          }}
        />
      )}
    </div>
  );
}
