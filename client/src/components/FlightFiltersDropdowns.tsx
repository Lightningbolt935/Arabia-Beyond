import React, { useState, useEffect, useRef } from 'react';
import { useAppSettings } from '../context/AppSettings';
import { ChevronDown, X } from 'lucide-react';

interface FlightFiltersDropdownsProps {
    origin: string;
    destination: string;
    flights: any[];
    onFilterChange: (filtered: any[]) => void;
}

const COMMON_AIRPORTS: Record<string, string> = {
    // Saudi Arabia & Middle East
    'RUH': 'King Khalid International Airport',
    'JED': 'King Abdulaziz International Airport',
    'DMM': 'King Fahd International Airport',
    'MED': 'Prince Mohammad bin Abdulaziz Airport',
    'ULH': 'AlUla International Airport',
    'DXB': 'Dubai International Airport',
    'DOH': 'Hamad International Airport',
    'AUH': 'Zayed International Airport',
    'MCT': 'Muscat International Airport',

    // India
    'DEL': 'Indira Gandhi International Airport',
    'BOM': 'Chhatrapati Shivaji Maharaj International Airport',
    'BLR': 'Kempegowda International Airport',
    'HYD': 'Rajiv Gandhi International Airport',
    'MAA': 'Chennai International Airport',
    'CCU': 'Netaji Subhas Chandra Bose International Airport',
    'AMD': 'Sardar Vallabhbhai Patel International Airport',
    'PNQ': 'Pune Airport',
    'GOI': 'Goa International Airport',
    'GOX': 'Manohar International Airport (Mopa)',
    'COK': 'Cochin International Airport',
    'TRV': 'Trivandrum International Airport',
    'CCJ': 'Calicut International Airport',
    'ATQ': 'Sri Guru Ram Dass Jee International Airport',
    'SXR': 'Sheikh ul-Alam International Airport',
    'JAI': 'Jaipur International Airport',
    'LKO': 'Chaudhary Charan Singh International Airport',
    'Gau': 'Lokpriya Gopinath Bordoloi International Airport',
    'BBI': 'Biju Patnaik International Airport',
    'IXB': 'Bagdogra International Airport',
    'IXM': 'Madurai Airport',
    'IXC': 'Shaheed Bhagat Singh International Airport',
    'PAT': 'Jay Prakash Narayan Airport',
    'VNS': 'Lal Bahadur Shastri International Airport',
    'TRZ': 'Tiruchirappalli International Airport',

    // US & Canada
    'JFK': 'John F. Kennedy International Airport',
    'LGA': 'LaGuardia Airport',
    'EWR': 'Newark Liberty International Airport',
    'LAX': 'Los Angeles International Airport',
    'SFO': 'San Francisco International Airport',
    'ORD': 'O\'Hare International Airport',
    'ATL': 'Hartsfield-Jackson Atlanta International Airport',
    'SEA': 'Seattle-Tacoma International Airport',
    'MIA': 'Miami International Airport',
    'DFW': 'Dallas/Fort Worth International Airport',
    'YYZ': 'Toronto Pearson International Airport',
    'YVR': 'Vancouver International Airport',

    // Europe
    'LHR': 'Heathrow Airport',
    'LGW': 'Gatwick Airport',
    'CDG': 'Charles de Gaulle Airport',
    'ORY': 'Paris Orly Airport',
    'FRA': 'Frankfurt Airport',
    'MUC': 'Munich Airport',
    'AMS': 'Amsterdam Airport Schiphol',
    'MAD': 'Adolfo Suárez Madrid-Barajas Airport',
    'BCN': 'Josep Tarradellas Barcelona-El Prat Airport',
    'FCO': 'Leonardo da Vinci-Fiumicino Airport',
    'ZRH': 'Zurich Airport',

    // Asia-Pacific
    'SIN': 'Changi Airport',
    'KUL': 'Kuala Lumpur International Airport',
    'BKK': 'Suvarnabhumi Airport',
    'HKG': 'Hong Kong International Airport',
    'NRT': 'Narita International Airport',
    'HND': 'Haneda Airport',
    'ICN': 'Incheon International Airport',
    'SYD': 'Sydney Kingsford Smith Airport',
    'MEL': 'Melbourne Airport',
    'DPS': 'Ngurah Rai International Airport (Bali)'
};

const COMMON_AIRLINES: Record<string, string> = {
    'SV': 'Saudia', 'XY': 'flynas', 'F3': 'flyadeal',
    'EK': 'Emirates', 'QR': 'Qatar Airways', 'EY': 'Etihad Airways',
    'TK': 'Turkish Airlines', 'BA': 'British Airways', 'LH': 'Lufthansa',
    'AF': 'Air France', 'KL': 'KLM', 'SQ': 'Singapore Airlines',
    '6E': 'IndiGo', 'AI': 'Air India', 'UK': 'Vistara', 'SG': 'SpiceJet',
    'I5': 'AirAsia India', 'G8': 'Go First', 'QP': 'Akasa Air', 'IX': 'Air India Express',
    'AA': 'American Airlines', 'DL': 'Delta Air Lines', 'UA': 'United Airlines',
    'CX': 'Cathay Pacific', 'AC': 'Air Canada', 'QF': 'Qantas', 'VS': 'Virgin Atlantic',
    'JL': 'Japan Airlines', 'NH': 'ANA', 'NZ': 'Air New Zealand',
    'SU': 'Aeroflot', 'IB': 'Iberia', 'AZ': 'Alitalia',
    'FR': 'Ryanair', 'U2': 'easyJet', 'W6': 'Wizz Air', 'VY': 'Vueling', 'DY': 'Norwegian',
    'TP': 'TAP Air Portugal', 'AY': 'Finnair', 'LX': 'Swiss', 'OS': 'Austrian Airlines',
};

export default function FlightFiltersDropdowns({ origin, destination, flights = [], onFilterChange }: FlightFiltersDropdownsProps) {
    const defaultOrigin = origin || "Origin";
    const defaultDest = destination || "Destination";
    const { convertPrice } = useAppSettings();

    const [priceRange, setPriceRange] = useState(50000);
    const [stops, setStops] = useState<number[]>([]);
    const [airlines, setAirlines] = useState<string[]>([]);
    const [depAirports, setDepAirports] = useState<string[]>([]);
    const [arrAirports, setArrAirports] = useState<string[]>([]);
    const [depTimes, setDepTimes] = useState<string[]>([]);
    const [arrTimes, setArrTimes] = useState<string[]>([]);

    const [activeDropdown, setActiveDropdown] = useState<string | null>(null);
    const popoverRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (flights.length > 0) {
            const max = Math.max(...flights.map(f => parseFloat(f.price) || 0));
            setPriceRange(Math.ceil(max));
        }
    }, [flights]);

    useEffect(() => {
        if (!flights || flights.length === 0) {
            onFilterChange([]);
            return;
        }

        const filtered = flights.filter(f => {
            if (parseFloat(f.price) > priceRange) return false;
            if (stops.length > 0 && !stops.includes(Number(f.stops))) return false;
            if (airlines.length > 0 && !airlines.includes(f.airlineCode)) return false;
            if (depAirports.length > 0 && !depAirports.includes(f.origin)) return false;
            if (arrAirports.length > 0 && !arrAirports.includes(f.destination)) return false;

            if (depTimes.length > 0) {
                const hour = parseInt((f.departureTime || "00:00").split(':')[0], 10);
                const matched = depTimes.some(timeRange => {
                    if (timeRange === 'before6') return hour < 6;
                    if (timeRange === '6to12') return hour >= 6 && hour < 12;
                    if (timeRange === '12to18') return hour >= 12 && hour < 18;
                    if (timeRange === 'after18') return hour >= 18;
                    return false;
                });
                if (!matched) return false;
            }

            if (arrTimes.length > 0) {
                const hour = parseInt((f.arrivalTime || "00:00").split(':')[0], 10);
                const matched = arrTimes.some(timeRange => {
                    if (timeRange === 'before6') return hour < 6;
                    if (timeRange === '6to12') return hour >= 6 && hour < 12;
                    if (timeRange === '12to18') return hour >= 12 && hour < 18;
                    if (timeRange === 'after18') return hour >= 18;
                    return false;
                });
                if (!matched) return false;
            }

            return true;
        });

        onFilterChange(filtered);
    }, [priceRange, stops, airlines, depAirports, arrAirports, depTimes, arrTimes, flights]);

    useEffect(() => {
        function handleClickOutside(event: MouseEvent) {
            if (popoverRef.current && !popoverRef.current.contains(event.target as Node)) {
                setActiveDropdown(null);
            }
        }
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    const getMinPrice = (filterFn?: (flight: any) => boolean) => {
        const validFlights = filterFn ? flights.filter(filterFn) : flights;
        if (!validFlights.length) return undefined;
        const min = Math.min(...validFlights.map(f => parseFloat(f.price) || Infinity));
        if (min === Infinity) return undefined;
        return convertPrice(min.toString(), validFlights[0].currency);
    };

    const isAirline = (f: any, code: string) => f.airlineCode === code;
    const uniqueOrigins = Array.from(new Set(flights.map(f => f.origin))).filter(Boolean);
    const uniqueDestinations = Array.from(new Set(flights.map(f => f.destination))).filter(Boolean);
    const uniqueAirlines = Array.from(new Set(flights.map(f => f.airlineCode))).filter(Boolean);

    const getOriginName = (code: string) => {
        if (COMMON_AIRPORTS[code]) return COMMON_AIRPORTS[code];
        const flight = flights.find(f => f.origin === code);
        return flight?.originCity ? `${flight.originCity} Airport` : code;
    };

    const getDestName = (code: string) => {
        if (COMMON_AIRPORTS[code]) return COMMON_AIRPORTS[code];
        const flight = flights.find(f => f.destination === code);
        return flight?.destinationCity ? `${flight.destinationCity} Airport` : code;
    };

    const toggleArrayItem = (setter: React.Dispatch<React.SetStateAction<any[]>>, value: any, checked: boolean) => {
        setter(prev => checked ? [...prev, value] : prev.filter(item => item !== value));
    };

    const toggleTimeItem = (setter: React.Dispatch<React.SetStateAction<string[]>>, time: string) => {
        setter(prev => prev.includes(time) ? prev.filter(t => t !== time) : [...prev, time]);
    };

    const maxFlightPrice = flights.length > 0 ? Math.ceil(Math.max(...flights.map(f => parseFloat(f.price) || 0))) : 50000;
    const hasActiveFilters = stops.length > 0 || airlines.length > 0 || depAirports.length > 0 || arrAirports.length > 0 || depTimes.length > 0 || arrTimes.length > 0 || (flights.length > 0 && priceRange < maxFlightPrice);

    const resetFilters = () => {
        setStops([]);
        setAirlines([]);
        setDepAirports([]);
        setArrAirports([]);
        setDepTimes([]);
        setArrTimes([]);
        setPriceRange(maxFlightPrice);
        setActiveDropdown(null);
    };

    const renderCheckboxItem = (label: string, checked: boolean, onChange: (c: boolean) => void, price?: string) => (
        <label className="flex items-center justify-between cursor-pointer group py-1.5 px-2 rounded-lg hover:bg-[#FAF7F0] transition-colors">
            <div className="flex items-center gap-2.5 min-w-0">
                <input
                    type="checkbox"
                    checked={checked}
                    onChange={(e) => onChange(e.target.checked)}
                    className="w-4 h-4 rounded border-[#D4C7A9] bg-white text-[#0B4232] accent-[#0B4232] focus:ring-[#0B4232] shrink-0"
                />
                <span className="text-sm text-[#374B44] group-hover:text-[#0F241D] font-medium transition-colors truncate">{label}</span>
            </div>
            {price !== undefined && (
                <span className="text-xs font-bold text-[#0B4232] ml-3 shrink-0">{price}</span>
            )}
        </label>
    );

    const timeBtnClass = (active: boolean) =>
        `flex flex-col items-center justify-center p-2.5 border rounded-xl text-xs font-semibold transition-all ${
            active
                ? 'border-[#0B4232] bg-[#0B4232] text-white'
                : 'border-[#E6DEC8] bg-[#FAF7F0] text-[#374B44] hover:border-[#C4942E]'
        }`;

    const FilterDropdownButton = ({ id, label, count }: { id: string; label: string; count?: number }) => {
        const isOpen = activeDropdown === id;
        const isFiltered = (count || 0) > 0;
        return (
            <button
                type="button"
                onClick={() => setActiveDropdown(isOpen ? null : id)}
                className={`px-3.5 py-2 rounded-full text-xs font-bold flex items-center gap-1.5 border transition-all whitespace-nowrap ${
                    isOpen
                        ? 'bg-[#0B4232] text-white border-[#0B4232] shadow-sm'
                        : isFiltered
                            ? 'bg-[#FAF2DE] text-[#8F6514] border-[#C4942E]'
                            : 'bg-[#FAF7F0] text-[#374B44] border-[#E6DEC8] hover:border-[#C4942E] hover:text-[#0F241D]'
                }`}
            >
                <span>{label}</span>
                {isFiltered && (
                    <span className={`px-1.5 py-0.2 rounded-full text-[10px] ${isOpen ? 'bg-white text-[#0B4232]' : 'bg-[#0B4232] text-white'}`}>
                        {count}
                    </span>
                )}
                <ChevronDown className={`w-3.5 h-3.5 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
            </button>
        );
    };

    return (
        <div ref={popoverRef} className="relative mb-6">
            <div className="bg-white border border-[#E6DEC8] shadow-sm rounded-2xl px-4 py-3 flex items-center gap-2.5 overflow-x-auto no-scrollbar">
                <span className="text-[11px] font-extrabold uppercase tracking-[0.18em] text-[#9C721B] shrink-0 mr-1">
                    Filter
                </span>
                <FilterDropdownButton id="stops" label="Stops" count={stops.length} />
                <FilterDropdownButton id="price" label="Max Price" count={flights.length > 0 && priceRange < maxFlightPrice ? 1 : 0} />
                <FilterDropdownButton id="times" label="Flight Times" count={depTimes.length + arrTimes.length} />
                <FilterDropdownButton id="airlines" label="Airlines" count={airlines.length} />
                {(uniqueOrigins.length > 1 || uniqueDestinations.length > 1) && (
                    <FilterDropdownButton id="airports" label="Airports" count={depAirports.length + arrAirports.length} />
                )}

                {hasActiveFilters && (
                    <button
                        type="button"
                        onClick={resetFilters}
                        className="ml-auto shrink-0 inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-bold text-[#0B4232] hover:text-white hover:bg-[#0B4232] border border-[#E6DEC8] transition-all"
                    >
                        <X className="w-3.5 h-3.5" /> Reset
                    </button>
                )}
            </div>

            {activeDropdown && (
                <div className="absolute left-0 right-0 md:right-auto md:min-w-[380px] md:max-w-[520px] mt-2 z-40 rounded-2xl bg-white border border-[#E6DEC8] shadow-2xl p-5">
                    {activeDropdown === 'stops' && (
                        <div className="space-y-2">
                            <h4 className="font-display text-base font-bold text-[#0F241D] mb-3 pb-2 border-b border-[#EFE9DB]">Stops</h4>
                            {renderCheckboxItem("Non Stop", stops.includes(0), (c) => toggleArrayItem(setStops, 0, c), getMinPrice(f => Number(f.stops) === 0))}
                            {renderCheckboxItem("1 Stop", stops.includes(1), (c) => toggleArrayItem(setStops, 1, c), getMinPrice(f => Number(f.stops) === 1))}
                            {renderCheckboxItem("2+ Stops", stops.includes(2), (c) => toggleArrayItem(setStops, 2, c), getMinPrice(f => Number(f.stops) >= 2))}
                        </div>
                    )}

                    {activeDropdown === 'price' && (
                        <div className="space-y-4">
                            <h4 className="font-display text-base font-bold text-[#0F241D] pb-2 border-b border-[#EFE9DB]">Maximum Fare</h4>
                            <div className="flex justify-between text-sm font-bold text-[#0B4232]">
                                <span>{getMinPrice() || 'SAR 0'}</span>
                                <span>{flights.length > 0 ? convertPrice(priceRange.toString(), flights[0].currency) : `SAR ${priceRange.toLocaleString()}`}</span>
                            </div>
                            <input
                                type="range"
                                min="0"
                                max={maxFlightPrice}
                                step="100"
                                value={priceRange}
                                onChange={(e) => setPriceRange(Number(e.target.value))}
                                className="w-full accent-[#0B4232] h-1.5 bg-[#E6DEC8] rounded-lg cursor-pointer"
                            />
                        </div>
                    )}

                    {activeDropdown === 'times' && (
                        <div className="space-y-5">
                            <div>
                                <h4 className="font-display text-base font-bold text-[#0F241D] mb-2.5">Departure from {defaultOrigin}</h4>
                                <div className="grid grid-cols-2 gap-2">
                                    <button type="button" onClick={() => toggleTimeItem(setDepTimes, 'before6')} className={timeBtnClass(depTimes.includes('before6'))}>🌅 Before 6 AM</button>
                                    <button type="button" onClick={() => toggleTimeItem(setDepTimes, '6to12')} className={timeBtnClass(depTimes.includes('6to12'))}>☀️ 6 AM – 12 PM</button>
                                    <button type="button" onClick={() => toggleTimeItem(setDepTimes, '12to18')} className={timeBtnClass(depTimes.includes('12to18'))}>🌇 12 PM – 6 PM</button>
                                    <button type="button" onClick={() => toggleTimeItem(setDepTimes, 'after18')} className={timeBtnClass(depTimes.includes('after18'))}>🌙 After 6 PM</button>
                                </div>
                            </div>
                            <div>
                                <h4 className="font-display text-base font-bold text-[#0F241D] mb-2.5">Arrival at {defaultDest}</h4>
                                <div className="grid grid-cols-2 gap-2">
                                    <button type="button" onClick={() => toggleTimeItem(setArrTimes, 'before6')} className={timeBtnClass(arrTimes.includes('before6'))}>🌅 Before 6 AM</button>
                                    <button type="button" onClick={() => toggleTimeItem(setArrTimes, '6to12')} className={timeBtnClass(arrTimes.includes('6to12'))}>☀️ 6 AM – 12 PM</button>
                                    <button type="button" onClick={() => toggleTimeItem(setArrTimes, '12to18')} className={timeBtnClass(arrTimes.includes('12to18'))}>🌇 12 PM – 6 PM</button>
                                    <button type="button" onClick={() => toggleTimeItem(setArrTimes, 'after18')} className={timeBtnClass(arrTimes.includes('after18'))}>🌙 After 6 PM</button>
                                </div>
                            </div>
                        </div>
                    )}

                    {activeDropdown === 'airlines' && (
                        <div className="max-h-72 overflow-y-auto pr-1 space-y-1">
                            <h4 className="font-display text-base font-bold text-[#0F241D] mb-2 sticky top-0 bg-white pb-2 border-b border-[#EFE9DB]">Airlines</h4>
                            {uniqueAirlines.map(code => {
                                const airlineName = COMMON_AIRLINES[code] || flights.find(f => f.airlineCode === code)?.airline || code;
                                return (
                                    <div key={code}>
                                        {renderCheckboxItem(`${airlineName} (${code})`, airlines.includes(code), (c) => toggleArrayItem(setAirlines, code, c), getMinPrice(f => isAirline(f, code)))}
                                    </div>
                                );
                            })}
                        </div>
                    )}

                    {activeDropdown === 'airports' && (
                        <div className="max-h-72 overflow-y-auto space-y-4">
                            {uniqueOrigins.length > 1 && (
                                <div>
                                    <h4 className="font-display text-base font-bold text-[#0F241D] mb-2 sticky top-0 bg-white py-1">Departure Airports</h4>
                                    <div className="space-y-1">
                                        {uniqueOrigins.map(code => (
                                            <div key={code}>
                                                {renderCheckboxItem(`${code} - ${getOriginName(code)}`, depAirports.includes(code), (c) => toggleArrayItem(setDepAirports, code, c))}
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}

                            {uniqueDestinations.length > 1 && (
                                <div>
                                    <h4 className="font-display text-base font-bold text-[#0F241D] mb-2 sticky top-0 bg-white py-1">Arrival Airports</h4>
                                    <div className="space-y-1">
                                        {uniqueDestinations.map(code => (
                                            <div key={code}>
                                                {renderCheckboxItem(`${code} - ${getDestName(code)}`, arrAirports.includes(code), (c) => toggleArrayItem(setArrAirports, code, c))}
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}
