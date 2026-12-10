import { useState, useEffect } from 'react';
import { useAppSettings } from '../context/AppSettings';

interface FlightFiltersSidebarProps {
    origin: string;
    destination: string;
    flights: any[];
    onFilterChange: (filtered: any[]) => void;
}

const COMMON_AIRPORTS: Record<string, string> = {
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
    '6E': 'IndiGo', 'AI': 'Air India', 'UK': 'Vistara', 'SG': 'SpiceJet',
    'I5': 'AirAsia India', 'G8': 'Go First', 'QP': 'Akasa Air', 'IX': 'Air India Express',
    'AA': 'American Airlines', 'DL': 'Delta Air Lines', 'UA': 'United Airlines',
    'BA': 'British Airways', 'LH': 'Lufthansa', 'AF': 'Air France', 'EK': 'Emirates',
    'QR': 'Qatar Airways', 'EY': 'Etihad Airways', 'SQ': 'Singapore Airlines',
    'CX': 'Cathay Pacific', 'AC': 'Air Canada', 'QF': 'Qantas', 'VS': 'Virgin Atlantic',
    'TK': 'Turkish Airlines', 'JL': 'Japan Airlines', 'NH': 'ANA', 'NZ': 'Air New Zealand',
    'KL': 'KLM', 'SU': 'Aeroflot', 'IB': 'Iberia', 'AZ': 'Alitalia', 'SV': 'Saudia',
    'FR': 'Ryanair', 'U2': 'easyJet', 'W6': 'Wizz Air', 'VY': 'Vueling', 'DY': 'Norwegian',
    'TP': 'TAP Air Portugal', 'AY': 'Finnair', 'LX': 'Swiss', 'OS': 'Austrian Airlines',
};

export default function FlightFiltersSidebar({ origin, destination, flights = [], onFilterChange }: FlightFiltersSidebarProps) {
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

    // Initial priceRange based on maximum flight price
    useEffect(() => {
        if (flights.length > 0) {
            const max = Math.max(...flights.map(f => parseFloat(f.price) || 0));
            setPriceRange(Math.ceil(max));
        }
    }, [flights]);

    // Apply filters whenever dependencies change
    useEffect(() => {
        if (!flights || flights.length === 0) {
            onFilterChange([]);
            return;
        }

        const filtered = flights.filter(f => {
            // Price filter
            if (parseFloat(f.price) > priceRange) return false;

            // Stops filter
            if (stops.length > 0 && !stops.includes(Number(f.stops))) return false;

            // Airline filter (by code)
            if (airlines.length > 0 && !airlines.includes(f.airlineCode)) return false;

            // Departure Airport filter
            if (depAirports.length > 0 && !depAirports.includes(f.origin)) return false;

            // Arrival Airport filter
            if (arrAirports.length > 0 && !arrAirports.includes(f.destination)) return false;

            // Departure Time filter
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

            // Arrival Time filter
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

    const getMinPrice = (filterFn?: (flight: any) => boolean) => {
        const validFlights = filterFn ? flights.filter(filterFn) : flights;
        if (!validFlights.length) return undefined;
        const min = Math.min(...validFlights.map(f => parseFloat(f.price) || Infinity));
        if (min === Infinity) return undefined;
        return convertPrice(min.toString(), validFlights[0]?.currency || 'GBP');
    };

    // Filter logic functions for 'getMinPrice' labels
    const isNonStop = (f: any) => Number(f.stops) === 0;
    const isOneStop = (f: any) => Number(f.stops) === 1;

    const getHour = (timeStr: string) => parseInt((timeStr || "00:00").split(':')[0], 10);
    const isBefore6am = (f: any) => getHour(f.departureTime) < 6;
    const isAfter6pm = (f: any) => getHour(f.departureTime) >= 18;
    const isAirline = (f: any, code: string) => f.airlineCode === code;

    // Extract unique origin and destination airports
    const uniqueOrigins = Array.from(new Set(flights.map(f => f.origin))).filter(Boolean);
    const uniqueDestinations = Array.from(new Set(flights.map(f => f.destination))).filter(Boolean);

    // Helpers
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

    const renderCheckboxItem = (label: string, checked: boolean, onChange: (c: boolean) => void, price?: string) => (
        <label className="flex items-center justify-between cursor-pointer group py-1.5">
            <div className="flex items-center gap-3 min-w-0">
                <input
                    type="checkbox"
                    checked={checked}
                    onChange={(e) => onChange(e.target.checked)}
                    className="w-4 h-4 rounded border-[#D4C7A9] bg-white text-[#0B4232] accent-[#0B4232] focus:ring-[#0B4232] transition-all shrink-0"
                />
                <span className="text-sm text-[#374B44] group-hover:text-[#0B4232] font-medium transition-colors truncate">{label}</span>
            </div>
            {price !== undefined && (
                <span className="text-xs font-semibold text-[#5B6E66] group-hover:text-[#0B4232] transition-colors shrink-0 ml-2">{price}</span>
            )}
        </label>
    );

    const isTimeActive = (timeSetter: string[], time: string) => timeSetter.includes(time);
    const timeBtnClass = (active: boolean) => "flex flex-col items-center justify-center p-3 border rounded-xl transition-all text-xs font-semibold " + (active ? "border-[#0B4232] bg-[#0B4232] text-white shadow-sm" : "border-[#E6DEC8] bg-[#FAF7F0] hover:border-[#C4942E] text-[#374B44]");

    return (
        <aside className="w-full lg:w-72 shrink-0 hidden lg:block space-y-4">
            {/* One Way Price */}
            <div className="bg-white border border-[#E6DEC8] shadow-sm rounded-2xl p-5">
                <h3 className="font-display text-lg font-bold text-[#0F241D] mb-4 pb-3 border-b border-[#EFE9DB]">Max Price</h3>
                <div className="space-y-4">
                    <div className="flex justify-between items-center text-sm font-bold text-[#0B4232]">
                        <span>{getMinPrice() || 'SAR 0'}</span>
                        <span>{flights.length > 0 ? convertPrice(priceRange.toString(), flights[0].currency) : `SAR ${priceRange.toLocaleString()}`}</span>
                    </div>
                    <input
                        type="range"
                        min="0"
                        max={flights.length > 0 ? Math.ceil(Math.max(...flights.map(f => parseFloat(f.price) || 0))) : 50000}
                        step="100"
                        value={priceRange}
                        onChange={(e) => setPriceRange(Number(e.target.value))}
                        className="w-full accent-[#0B4232] h-1.5 bg-[#E6DEC8] rounded-lg appearance-none cursor-pointer"
                    />
                </div>
            </div>

            {/* Popular Filters */}
            <div className="bg-white border border-[#E6DEC8] shadow-sm rounded-2xl p-5">
                <h3 className="font-display text-lg font-bold text-[#0F241D] mb-4 pb-3 border-b border-[#EFE9DB]">Popular Filters</h3>
                <div className="space-y-1">
                    {renderCheckboxItem("Non Stop", stops.includes(0), (c) => toggleArrayItem(setStops, 0, c), getMinPrice(isNonStop))}
                    {renderCheckboxItem("1 Stop", stops.includes(1), (c) => toggleArrayItem(setStops, 1, c), getMinPrice(isOneStop))}
                    {renderCheckboxItem("Early Morning Departures", depTimes.includes('before6'), (c) => toggleArrayItem(setDepTimes, 'before6', c), getMinPrice(isBefore6am))}
                    {renderCheckboxItem("Late Departures", depTimes.includes('after18'), (c) => toggleArrayItem(setDepTimes, 'after18', c), getMinPrice(isAfter6pm))}
                </div>
            </div>

            {/* Departure Airports */}
            <div className="bg-white border border-[#E6DEC8] shadow-sm rounded-2xl p-5">
                <h3 className="font-display text-lg font-bold text-[#0F241D] mb-4 pb-3 border-b border-[#EFE9DB]">Departure Airports</h3>
                <div className="space-y-1">
                    {uniqueOrigins.length > 0 ? (
                        uniqueOrigins.map(code => (
                            <div key={code}>
                                {renderCheckboxItem(`${getOriginName(code)} (${code})`, depAirports.includes(code), (c) => toggleArrayItem(setDepAirports, code, c), getMinPrice(f => f.origin === code))}
                            </div>
                        ))
                    ) : (
                        <div className="text-sm text-[#4F635B]">
                            {defaultOrigin}
                        </div>
                    )}
                </div>
            </div>

            {/* Arrival Airports */}
            <div className="bg-white border border-[#E6DEC8] shadow-sm rounded-2xl p-5">
                <h3 className="font-display text-lg font-bold text-[#0F241D] mb-4 pb-3 border-b border-[#EFE9DB]">Arrival Airports</h3>
                <div className="space-y-1">
                    {uniqueDestinations.length > 0 ? (
                        uniqueDestinations.map(code => (
                            <div key={code}>
                                {renderCheckboxItem(`${getDestName(code)} (${code})`, arrAirports.includes(code), (c) => toggleArrayItem(setArrAirports, code, c), getMinPrice(f => f.destination === code))}
                            </div>
                        ))
                    ) : (
                        <div className="text-sm text-[#4F635B]">
                            {defaultDest}
                        </div>
                    )}
                </div>
            </div>

            {/* Departure Times */}
            <div className="bg-white border border-[#E6DEC8] shadow-sm rounded-2xl p-5">
                <h3 className="font-display text-lg font-bold text-[#0F241D] mb-4 pb-3 border-b border-[#EFE9DB]">Departure From {defaultOrigin}</h3>
                <div className="grid grid-cols-2 gap-2">
                    <button onClick={() => toggleTimeItem(setDepTimes, 'before6')} className={timeBtnClass(isTimeActive(depTimes, 'before6'))}>
                        <span className="text-base mb-1">🌅</span> Before 6 am
                    </button>
                    <button onClick={() => toggleTimeItem(setDepTimes, '6to12')} className={timeBtnClass(isTimeActive(depTimes, '6to12'))}>
                        <span className="text-base mb-1">☀️</span> 6 am - 12 pm
                    </button>
                    <button onClick={() => toggleTimeItem(setDepTimes, '12to18')} className={timeBtnClass(isTimeActive(depTimes, '12to18'))}>
                        <span className="text-base mb-1">🌇</span> 12 pm - 6 pm
                    </button>
                    <button onClick={() => toggleTimeItem(setDepTimes, 'after18')} className={timeBtnClass(isTimeActive(depTimes, 'after18'))}>
                        <span className="text-base mb-1">🌙</span> After 6 pm
                    </button>
                </div>
            </div>

            {/* Arrival Times */}
            <div className="bg-white border border-[#E6DEC8] shadow-sm rounded-2xl p-5">
                <h3 className="font-display text-lg font-bold text-[#0F241D] mb-4 pb-3 border-b border-[#EFE9DB]">Arrival at {defaultDest}</h3>
                <div className="grid grid-cols-2 gap-2">
                    <button onClick={() => toggleTimeItem(setArrTimes, 'before6')} className={timeBtnClass(isTimeActive(arrTimes, 'before6'))}>
                        <span className="text-base mb-1">🌅</span> Before 6 am
                    </button>
                    <button onClick={() => toggleTimeItem(setArrTimes, '6to12')} className={timeBtnClass(isTimeActive(arrTimes, '6to12'))}>
                        <span className="text-base mb-1">☀️</span> 6 am - 12 pm
                    </button>
                    <button onClick={() => toggleTimeItem(setArrTimes, '12to18')} className={timeBtnClass(isTimeActive(arrTimes, '12to18'))}>
                        <span className="text-base mb-1">🌇</span> 12 pm - 6 pm
                    </button>
                    <button onClick={() => toggleTimeItem(setArrTimes, 'after18')} className={timeBtnClass(isTimeActive(arrTimes, 'after18'))}>
                        <span className="text-base mb-1">🌙</span> After 6 pm
                    </button>
                </div>
            </div>

            {/* Airlines */}
            <div className="bg-white border border-[#E6DEC8] shadow-sm rounded-2xl p-5 mb-8">
                <h3 className="font-display text-lg font-bold text-[#0F241D] mb-4 pb-3 border-b border-[#EFE9DB]">Airlines</h3>
                <div className="space-y-1">
                    {Array.from(new Set(flights.map(f => f.airlineCode))).filter(Boolean).map(code => {
                        const airlineName = COMMON_AIRLINES[code] || flights.find(f => f.airlineCode === code)?.airline || code;
                        return (
                            <div key={code}>
                                {renderCheckboxItem(
                                    airlineName,
                                    airlines.includes(code),
                                    (c) => toggleArrayItem(setAirlines, code, c),
                                    getMinPrice(f => isAirline(f, code))
                                )}
                            </div>
                        );
                    })}
                </div>
            </div>
        </aside>
    );
}
