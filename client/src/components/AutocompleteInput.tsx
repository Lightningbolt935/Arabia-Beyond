import React, { useState, useEffect, useRef } from 'react';
import { searchLocations } from '../services/api';

interface AutocompleteInputProps {
    value: string;
    onChange: (val: string) => void;
    placeholder?: string;
    icon?: string;
    customClasses?: string;
    returnNameInsteadOfIata?: boolean;
    alignRight?: boolean;
}

export default function AutocompleteInput({ value, onChange, placeholder, icon, customClasses, returnNameInsteadOfIata, alignRight }: AutocompleteInputProps) {
    const [query, setQuery] = useState(value);
    const [options, setOptions] = useState<any[]>([]);
    const [loading, setLoading] = useState(false);
    const [isOpen, setIsOpen] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const wrapperRef = useRef<HTMLDivElement>(null);
    const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    useEffect(() => {
        if (!isOpen) {
            setQuery(value);
        }
    }, [value, isOpen]);

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (wrapperRef.current && !wrapperRef.current.contains(event.target as Node)) {
                setIsOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const fetchOptions = async (searchTerm: string) => {
        if (!searchTerm || searchTerm.length < 2) {
            setOptions([]);
            setIsOpen(false);
            return;
        }

        setLoading(true);
        setError(null);
        try {
            const results = await searchLocations(searchTerm);
            if (Array.isArray(results)) {
                setOptions(results);
                setIsOpen(true);
            } else if (results.data) {
                setOptions(results.data);
                setIsOpen(true);
            } else {
                setOptions([]);
            }
        } catch {
            setError('Failed to fetch locations');
            setOptions([]);
        } finally {
            setLoading(false);
        }
    };

    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const val = e.target.value;
        setQuery(val);
        onChange(val);

        if (debounceRef.current) clearTimeout(debounceRef.current);
        debounceRef.current = setTimeout(() => {
            fetchOptions(val);
        }, 50);
    };

    const handleSelectOption = (opt: any) => {
        const iata = opt.iataCode || opt.id;
        const name = opt.name || opt.address?.cityName;
        const displayVal = name ? `${name} (${iata})` : iata;

        setQuery(returnNameInsteadOfIata && name ? name : displayVal);
        onChange(returnNameInsteadOfIata && name ? name : iata);
        setIsOpen(false);
    };

    return (
        <div className="relative w-full h-full" ref={wrapperRef}>
            <div className="relative h-full">
                {icon && <span className="absolute left-3 top-1/2 -translate-y-1/2 text-[#C4942E]">{icon}</span>}
                <input
                    value={query}
                    onChange={handleInputChange}
                    onFocus={() => { if (options.length > 0) setIsOpen(true); }}
                    placeholder={placeholder}
                    className={customClasses || "w-full h-full bg-transparent border-none px-4 py-2 text-base font-bold text-[#0F241D] placeholder:text-[#8E9B95] focus:outline-none focus:ring-0"}
                />
                {loading && (
                    <div className="absolute right-3 top-1/2 -translate-y-1/2">
                        <svg className="animate-spin h-4 w-4 text-[#0B4232]" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3"></circle>
                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                        </svg>
                    </div>
                )}
            </div>

            {isOpen && options.length > 0 && (
                <div className={`absolute z-[140] w-[90vw] sm:w-[360px] md:w-[390px] ${alignRight ? 'right-0' : 'left-0'} mt-3 bg-white rounded-3xl shadow-[0_24px_60px_rgba(11,66,50,0.18)] border border-[#E6DEC8] max-h-[400px] overflow-y-auto animate-in fade-in slide-in-from-top-4 p-3 no-scrollbar`}>
                    <div className="px-4 py-2.5 border-b border-[#EFE9DB] mb-2 flex items-center justify-between">
                        <span className="text-[10px] font-extrabold text-[#0B4232] uppercase tracking-[0.2em]">Airports &amp; Cities</span>
                        <span className="text-[10px] text-[#9C721B] font-semibold">Arabia Beyond</span>
                    </div>
                    {options.map((opt, idx) => (
                        <div
                            key={opt.id || idx}
                            onClick={() => handleSelectOption(opt)}
                            className="px-4 py-3 hover:bg-[#FAF7F0] cursor-pointer flex items-center justify-between group transition-all rounded-2xl mb-1 last:mb-0 border border-transparent hover:border-[#E6DEC8]"
                        >
                            <div className="flex items-center gap-3.5 min-w-0">
                                <div className="w-10 h-10 rounded-xl bg-[#EDF5F2] border border-[#D4E6DF] flex items-center justify-center text-[#0B4232] group-hover:bg-[#0B4232] group-hover:text-[#E8C56E] transition-all text-base shrink-0">
                                    {opt.iataCode ? '🛫' : '📍'}
                                </div>
                                <div className="flex flex-col min-w-0">
                                    <span className="text-sm font-bold text-[#0F241D] group-hover:text-[#0B4232] transition-colors truncate">
                                        {opt.name || opt.address?.cityName}
                                    </span>
                                    <span className="text-[11px] font-medium text-[#5B6E66] truncate max-w-[190px]">
                                        {opt.detailedName || opt.address?.countryName}
                                    </span>
                                </div>
                            </div>
                            <div className="flex flex-col items-end shrink-0 ml-2">
                                <span className="text-xs font-black text-[#0B4232] bg-[#FAF2DE] border border-[#E6D19C] group-hover:bg-[#0B4232] group-hover:text-white px-3 py-1 rounded-xl transition-all">
                                    {opt.iataCode || opt.id}
                                </span>
                                {opt.address?.cityName && opt.name !== opt.address.cityName && (
                                    <span className="text-[9px] font-semibold text-[#6E7F78] mt-1 uppercase tracking-widest">{opt.address.cityName}</span>
                                )}
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {isOpen && !loading && options.length === 0 && query.length >= 2 && !error && (
                <div className="absolute z-50 w-full mt-2 bg-white rounded-3xl shadow-2xl border border-[#E6DEC8] p-7 text-center animate-in fade-in zoom-in-95">
                    <div className="text-3xl mb-3 text-[#C4942E]">✦</div>
                    <div className="text-sm font-bold text-[#0F241D] mb-1">No matching airports</div>
                    <div className="text-[11px] font-medium text-[#5B6E66] uppercase tracking-wider">Try Riyadh, Jeddah, Dubai or IATA code</div>
                </div>
            )}
        </div>
    );
}
