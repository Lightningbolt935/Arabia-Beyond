import React, { useState, useEffect, useRef } from 'react';
import { useAppSettings } from '../context/AppSettings';
import { getCalendarPrices } from '../services/api';

interface CustomDatePickerProps {
    value: string;
    onChange: (val: string) => void;
    placeholder: string;
    origin?: string;
    destination?: string;
    minDate?: string;
    customClasses?: string;
    alignRight?: boolean;
    disabled?: boolean;
}

const MONTH_NAMES = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const DAYS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];

export default function CustomDatePicker({
    value,
    onChange,
    placeholder,
    origin,
    destination,
    minDate,
    customClasses,
    alignRight,
    disabled
}: CustomDatePickerProps) {
    const { convertPrice, currency: appCurrency } = useAppSettings();
    const [isOpen, setIsOpen] = useState(false);
    const [currentMonth, setCurrentMonth] = useState(() => {
        if (value) {
            const d = new Date(value);
            if (!isNaN(d.getTime())) return d;
        }
        return new Date();
    });
    const [apiPrices, setApiPrices] = useState<Record<string, number>>({});
    const [isLoadingPrices, setIsLoadingPrices] = useState(false);
    const wrapperRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        function handleClickOutside(event: MouseEvent) {
            if (wrapperRef.current && !wrapperRef.current.contains(event.target as Node)) {
                setIsOpen(false);
            }
        }
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    useEffect(() => {
        let isMounted = true;
        const validOrigin = origin && /^[A-Z]{3}$/i.test(origin.trim());
        const validDest = destination && /^[A-Z]{3}$/i.test(destination.trim());
        if (validOrigin && validDest) {
            setIsLoadingPrices(true);
            getCalendarPrices(origin!.trim().toUpperCase(), destination!.trim().toUpperCase()).then(prices => {
                if (isMounted) {
                    setApiPrices(prices);
                    setIsLoadingPrices(false);
                }
            }).catch(() => {
                if (isMounted) setIsLoadingPrices(false);
            });
        }
        return () => { isMounted = false; };
    }, [origin, destination]);

    const year = currentMonth.getFullYear();
    const month = currentMonth.getMonth();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const firstDayIndex = new Date(year, month, 1).getDay();

    const handlePrevMonth = (e: React.MouseEvent) => {
        e.stopPropagation();
        setCurrentMonth(new Date(year, month - 1, 1));
    };
    const handleNextMonth = (e: React.MouseEvent) => {
        e.stopPropagation();
        setCurrentMonth(new Date(year, month + 1, 1));
    };

    const onSelectDate = (day: number) => {
        const d = new Date(year, month, day);
        const yyyy = d.getFullYear();
        const mm = String(d.getMonth() + 1).padStart(2, '0');
        const dd = String(d.getDate()).padStart(2, '0');
        onChange(`${yyyy}-${mm}-${dd}`);
        setIsOpen(false);
    };

    let displayValue = "";
    if (value) {
        const d = new Date(value);
        if (!isNaN(d.getTime())) {
            displayValue = `${d.getDate()} ${MONTH_NAMES[d.getMonth()].slice(0, 3)} ${d.getFullYear()}`;
        }
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    let minD = today;
    if (minDate) {
        const parsedMin = new Date(minDate);
        if (!isNaN(parsedMin.getTime())) {
            parsedMin.setHours(0, 0, 0, 0);
            minD = parsedMin;
        }
    }

    let minPrice = Infinity;
    Object.values(apiPrices).forEach(p => {
        if (p < minPrice) minPrice = p;
    });

    const prefersLightInk = customClasses?.includes('text-[#FBF8F1]') || customClasses?.includes('text-white');

    return (
        <div className="relative w-full" ref={wrapperRef}>
            <div
                onClick={() => !disabled && setIsOpen(!isOpen)}
                className={`${customClasses || "w-full bg-[#FAF7F0] border border-[#E6DEC8] rounded-2xl px-4 py-2.5 text-sm text-[#0F241D] focus:outline-none focus:ring-2 focus:ring-[#0B4232]/25 transition-all flex items-center justify-between min-h-[44px]"} ${disabled ? 'opacity-40 cursor-not-allowed' : 'cursor-pointer'}`}
            >
                <span className={`${displayValue ? "font-bold" : "font-medium"} ${
                    prefersLightInk
                        ? (displayValue ? 'text-[#FBF8F1]' : 'text-[#C7D6CF]/60')
                        : (displayValue ? 'text-[#0F241D]' : 'text-[#8E9B95]')
                }`}>
                    {displayValue || placeholder}
                </span>
            </div>

            {isOpen && !disabled && (
                <div className={`absolute z-[9999] mt-3 bg-white rounded-3xl shadow-[0_24px_60px_rgba(11,66,50,0.18)] border border-[#E6DEC8] p-4 w-[290px] sm:w-76 md:w-80 ${alignRight ? 'right-0' : 'left-1/2 -translate-x-1/2 md:left-0 md:translate-x-0'} animate-in fade-in slide-in-from-top-2 text-[#0F241D]`}>
                    <div className="flex items-center justify-between mb-3 px-1">
                        <button type="button" onClick={handlePrevMonth} className="w-8 h-8 flex items-center justify-center bg-[#FAF7F0] hover:bg-[#0B4232] border border-[#E6DEC8] rounded-full transition-colors text-[#0B4232] hover:text-white font-bold text-sm">&lt;</button>
                        <div className="font-display text-lg font-bold text-[#0F241D] tracking-wide">{MONTH_NAMES[month]} {year}</div>
                        <button type="button" onClick={handleNextMonth} className="w-8 h-8 flex items-center justify-center bg-[#FAF7F0] hover:bg-[#0B4232] border border-[#E6DEC8] rounded-full transition-colors text-[#0B4232] hover:text-white font-bold text-sm">&gt;</button>
                    </div>

                    <div className="grid grid-cols-7 mb-1.5">
                        {DAYS.map(d => (<div key={d} className="text-center text-[10px] font-extrabold text-[#9C721B] uppercase tracking-wider">{d}</div>))}
                    </div>

                    <div className="grid grid-cols-7 gap-1">
                        {Array.from({ length: firstDayIndex }).map((_, i) => <div key={`empty-${i}`} />)}
                        {Array.from({ length: daysInMonth }).map((_, i) => {
                            const d = i + 1;
                            const currentDate = new Date(year, month, d);
                            currentDate.setHours(0, 0, 0, 0);
                            const isPast = currentDate < minD;
                            const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
                            const isSelected = value === dateStr;
                            const price = apiPrices[dateStr] || null;
                            const isCheapest = price !== null && price === minPrice;

                            return (
                                <button type="button" key={d} disabled={isPast} onClick={(e) => { e.preventDefault(); onSelectDate(d); }}
                                    className={`flex flex-col items-center justify-center p-1 rounded-xl transition-all border border-transparent min-h-[42px] relative overflow-hidden group ${
                                        isPast
                                            ? 'opacity-30 cursor-not-allowed'
                                            : 'cursor-pointer hover:border-[#C4942E]/50 hover:bg-[#FAF7F0]'
                                    } ${
                                        isSelected
                                            ? '!bg-[#0B4232] !text-white !border-[#0B4232] shadow-md scale-105 z-10'
                                            : ''
                                    } ${
                                        isCheapest && !isSelected && !isPast ? 'bg-[#FAF2DE] border-[#E6D19C]' : ''
                                    }`}>
                                    <span className={`text-xs font-bold ${isSelected ? 'text-white' : 'text-[#0F241D]'}`}>{d}</span>
                                    {price !== null && !isPast && (
                                        <span className={`text-[8px] leading-tight font-bold ${isSelected ? 'text-[#E8C56E]' : isCheapest ? 'text-[#9C721B]' : 'text-[#5B6E66]'}`}>
                                            {convertPrice(price.toString(), appCurrency)}
                                        </span>
                                    )}
                                </button>
                            );
                        })}
                    </div>
                    {origin && destination && minPrice < Infinity && !isLoadingPrices && (
                        <div className="mt-3 pt-2.5 border-t border-[#EFE9DB] text-center text-[10px] text-[#5B6E66] font-medium flex items-center justify-center gap-1.5">
                            <span className="w-2 h-2 rounded-full bg-[#C4942E] block" /> Lowest available fare highlighted
                        </div>
                    )}
                    {isLoadingPrices && (
                        <div className="mt-3 pt-2.5 border-t border-[#EFE9DB] text-center text-[10px] text-[#0B4232] font-medium animate-pulse">
                            Checking live fares...
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}
