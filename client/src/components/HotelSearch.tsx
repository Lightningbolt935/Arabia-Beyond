import React, { useState, useEffect, useRef } from 'react';
import { useAppSettings } from '../context/AppSettings';
import { useNavigate } from 'react-router-dom';
import { Building2, Calendar, Moon, Users, MapPin, TrendingUp } from 'lucide-react';
import { searchHotelDestinations } from '../services/api';
import CustomDatePicker from './CustomDatePicker';

interface HotelDestination {
  city: string;
  country: string;
  flag: string;
  region: string;
  popular: boolean;
}

function HotelDestinationInput({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const [query, setQuery] = useState(value);
  const [suggestions, setSuggestions] = useState<HotelDestination[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (!isOpen) setQuery(value);
  }, [value, isOpen]);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setQuery(val);
    onChange(val);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      setSuggestions(searchHotelDestinations(val));
      setIsOpen(true);
    }, 120);
  };

  const handleFocus = () => {
    setSuggestions(searchHotelDestinations(query));
    setIsOpen(true);
  };

  const handleSelect = (dest: HotelDestination) => {
    setQuery(dest.city);
    onChange(dest.city);
    setIsOpen(false);
  };

  const showingPopular = !query || query.length < 1;

  return (
    <div className="relative w-full" ref={wrapperRef}>
      <input
        value={query}
        onChange={handleInputChange}
        onFocus={handleFocus}
        placeholder="Riyadh, AlUla, Jeddah, Dubai..."
        autoComplete="off"
        className="w-full bg-transparent text-lg sm:text-xl font-extrabold text-[#0F241D] placeholder:text-[#8E9B95] focus:outline-none p-0 h-9 tracking-tight"
      />

      {isOpen && suggestions.length > 0 && (
        <div className="absolute z-[200] left-0 mt-3 w-[88vw] sm:w-[400px] bg-white rounded-3xl shadow-[0_24px_60px_rgba(11,66,50,0.18)] border border-[#E6DEC8] overflow-hidden animate-in fade-in slide-in-from-top-2 duration-200">
          <div className="px-5 py-3.5 border-b border-[#EFE9DB] flex items-center gap-2">
            {showingPopular
              ? <><TrendingUp size={13} className="text-[#C4942E]" /><span className="text-[10px] font-extrabold text-[#0B4232] uppercase tracking-widest">Popular Destinations</span></>
              : <><MapPin size={13} className="text-[#C4942E]" /><span className="text-[10px] font-extrabold text-[#0B4232] uppercase tracking-widest">Matching Cities</span></>
            }
          </div>

          <div className="max-h-[320px] overflow-y-auto p-2 no-scrollbar">
            {suggestions.map((dest, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => handleSelect(dest)}
                className="w-full flex items-center gap-3.5 px-4 py-3 hover:bg-[#FAF7F0] rounded-2xl transition-all group text-left border border-transparent hover:border-[#E6DEC8]"
              >
                <div className="w-10 h-10 rounded-xl bg-[#EDF5F2] border border-[#D4E6DF] flex items-center justify-center text-xl shrink-0">
                  {dest.flag}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-bold text-[#0F241D] group-hover:text-[#0B4232] transition-colors truncate">
                    {dest.city}
                  </div>
                  <div className="text-[11px] font-medium text-[#5B6E66]">
                    {dest.country} · {dest.region}
                  </div>
                </div>
                {dest.popular && (
                  <span className="text-[9px] font-extrabold text-[#8F6514] bg-[#FAF2DE] border border-[#E6D19C] px-2.5 py-0.5 rounded-full uppercase tracking-wider shrink-0">
                    Popular
                  </span>
                )}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export default function HotelSearch() {
  const { t } = useAppSettings();
  const navigate = useNavigate();
  const [city, setCity] = useState('');
  const [checkIn, setCheckIn] = useState('');
  const [checkOut, setCheckOut] = useState('');
  const [adults, setAdults] = useState(2);
  const [error, setError] = useState<string | null>(null);

  function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    if (!city || !checkIn || !checkOut) {
      setError('Please enter destination, check-in, and check-out dates.');
      return;
    }
    setError(null);
    const params = new URLSearchParams({ city, checkIn, checkOut, adults: adults.toString() });
    navigate(`/hotels?${params.toString()}`);
  }

  return (
    <div className="p-1">
      <form onSubmit={handleSearch} className="space-y-4">
        <div className="bg-[#FAF7F0] rounded-2xl border border-[#E6DEC8] divide-y divide-[#E6DEC8] relative">

          {/* DESTINATION */}
          <div className="p-4 sm:p-5 hover:bg-white/60 transition-all rounded-t-2xl">
            <label className="block text-[10px] font-extrabold text-[#9C721B] uppercase tracking-[0.18em] mb-1.5">
              City or Destination
            </label>
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-[#EDF5F2] border border-[#D4E6DF] flex items-center justify-center text-[#0B4232] shrink-0">
                <Building2 size={17} />
              </div>
              <HotelDestinationInput value={city} onChange={setCity} />
            </div>
          </div>

          {/* CHECK IN / OUT */}
          <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-[#E6DEC8]">
            <div className="p-4 sm:p-5 hover:bg-white/60 transition-all">
              <label className="block text-[10px] font-extrabold text-[#9C721B] uppercase tracking-[0.18em] mb-1.5">Check In</label>
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-[#EDF5F2] border border-[#D4E6DF] flex items-center justify-center text-[#0B4232] shrink-0">
                  <Calendar size={17} />
                </div>
                <CustomDatePicker
                  value={checkIn}
                  onChange={setCheckIn}
                  placeholder="Select date"
                  customClasses="w-full bg-transparent text-base sm:text-lg font-bold text-[#0F241D] focus:outline-none p-0 h-9 cursor-pointer flex items-center"
                />
              </div>
            </div>

            <div className="p-4 sm:p-5 hover:bg-white/60 transition-all">
              <label className="block text-[10px] font-extrabold text-[#9C721B] uppercase tracking-[0.18em] mb-1.5">Check Out</label>
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-[#EDF5F2] border border-[#D4E6DF] flex items-center justify-center text-[#0B4232] shrink-0">
                  <Moon size={17} />
                </div>
                <CustomDatePicker
                  value={checkOut}
                  onChange={setCheckOut}
                  minDate={checkIn}
                  alignRight={true}
                  placeholder="Select date"
                  customClasses="w-full bg-transparent text-base sm:text-lg font-bold text-[#0F241D] focus:outline-none p-0 h-9 cursor-pointer flex items-center"
                />
              </div>
            </div>
          </div>

          {/* GUESTS */}
          <div className="p-4 sm:p-5 hover:bg-white/60 transition-all rounded-b-2xl">
            <label className="block text-[10px] font-extrabold text-[#9C721B] uppercase tracking-[0.18em] mb-1.5">
              {t('travelers') || 'Guests'}
            </label>
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-[#EDF5F2] border border-[#D4E6DF] flex items-center justify-center text-[#0B4232] shrink-0">
                <Users size={17} />
              </div>
              <div className="flex items-baseline gap-2 flex-1">
                <input
                  type="number"
                  min={1}
                  max={10}
                  value={adults}
                  onChange={e => setAdults(Math.max(1, Number(e.target.value) || 1))}
                  className="w-12 bg-transparent text-xl font-extrabold text-[#0F241D] focus:outline-none p-0 h-9"
                />
                <span className="text-xs font-bold text-[#4F635B]">Guest{adults > 1 ? 's' : ''}</span>
              </div>
            </div>
          </div>
        </div>

        <button
          type="submit"
          className="w-full bg-[#0B4232] hover:bg-[#083326] text-white py-4 rounded-2xl font-extrabold text-sm tracking-wide shadow-[0_12px_30px_rgba(11,66,50,0.24)] border border-[#C4942E]/40 transition-all hover:-translate-y-0.5 active:scale-[0.98] flex items-center justify-center gap-2.5"
        >
          <span>Search Hotels</span><span className="text-[#E8C56E]">→</span>
        </button>
      </form>

      {error && (
        <div className="mt-3 text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-2xl px-4 py-2.5 font-semibold">
          {error}
        </div>
      )}
    </div>
  );
}
