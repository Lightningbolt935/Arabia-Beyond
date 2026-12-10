import axios from 'axios';

const BASE = (import.meta.env && import.meta.env.VITE_API_BASE) || '';

export interface ChatResponse {
  message: string;
  missing_info?: string[];
  suggested_chips?: string[];
  search_triggered?: boolean;
  flight_results?: any[];
  booking_stage?: string;
  selected_flight_index?: number | null;
  preferred_language?: string;
  preferred_currency?: string;
  seat_preference?: string;
  meal_preference?: string;
  passenger_info?: { title: string; firstName: string; lastName: string; gender: string; dob: string; nationality: string };
  contact_info?: { email: string; phone: string };
  redirect_to_payment?: boolean;
}

export const sendMessageToAI = async (message: string, history: any[] = [], savedTravelers?: any[]) => {
  try {
    const res = await axios.post<ChatResponse>(`${BASE}/api/ai/chat`, { message, history, savedTravelers });
    return res.data;
  } catch (err) {
    console.error('AI API Error', err);
    return { message: 'Server error', search_triggered: false } as ChatResponse;
  }
};

export const analyzeImage = async (imageBase64: string, mimeType: string) => {
  try {
    const res = await axios.post(`${BASE}/api/vision/analyze`, { imageBase64, mimeType });
    return res.data;
  } catch (err) {
    console.error('Vision API Error', err);
    throw err;
  }
};

// SOAP Response Transformer logic has been moved to the backend aggregator

// ─── API Functions ─────────────────────────────────────────────

export const searchFlights = async (params: { origin: string; destination: string; departureDate: string; returnDate?: string; adults?: number; cabin?: string }) => {
  try {
    // Call the unified endpoint which queries SOAP + REST + Galileo in parallel,
    // normalizes all of them into a standard format, deduplicates them, and sorts by best price.
    const res = await axios.get(`${BASE}/api/search/flights`, {
      params: {
        origin: params.origin,
        destination: params.destination,
        departureDate: params.departureDate,
        returnDate: params.returnDate,
        adults: params.adults || 1,
        cabin: params.cabin || 'ECONOMY',
      }
    });

    const allFlights: any[] = [];

    if (res.data?.data?.length > 0) {
      const formatTimeHelper = (dateStr: string) => {
        if (!dateStr) return '--:--';
        // Preserve airport local wall-clock time instead of converting to browser timezone
        const isoMatch = dateStr.match(/T(\d{2}:\d{2})/);
        if (isoMatch) return isoMatch[1];
        if (/^\d{2}:\d{2}/.test(dateStr)) return dateStr.slice(0, 5);
        try {
          const d = new Date(dateStr);
          if (isNaN(d.getTime())) return dateStr;
          return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        } catch { return dateStr; }
      };
      const extractDateHelper = (dateStr: string, fallbackDate: string) => {
        const m = (dateStr || '').match(/^(\d{4}-\d{2}-\d{2})/);
        return m ? m[1] : fallbackDate;
      };
      const formatDurationStr = (mins: number) => {
        if (!mins) return '--';
        const h = Math.floor(mins / 60);
        const m = mins % 60;
        return h > 0 ? `${h}h ${m}m` : `${m}m`;
      };

      for (const f of res.data.data) {
        const depDate = extractDateHelper(f.departureTime, params.departureDate);
        const arrDate = extractDateHelper(f.arrivalTime, params.returnDate || depDate);
        const mappedSegments = (f.segments || []).map((s: any) => ({
          ...s,
          departureTime: formatTimeHelper(s.departureTime),
          arrivalTime: formatTimeHelper(s.arrivalTime),
          departureDate: extractDateHelper(s.departureTime, depDate),
          arrivalDate: extractDateHelper(s.arrivalTime, arrDate),
        }));

        allFlights.push({
          id: f.id,
          source: f.source,
          isFallback: Boolean(f.isFallback || res.data?.isFallback),
          origin: f.origin,
          destination: f.destination,
          airline: f.airlineCode,
          airlineCode: f.airlineCode,
          price: f.price.toString(),
          currency: f.currency,
          departureTime: formatTimeHelper(f.departureTime),
          arrivalTime: formatTimeHelper(f.arrivalTime),
          departureDate: depDate,
          arrivalDate: arrDate,
          duration: formatDurationStr(f.durationMinutes),
          durationMinutes: f.durationMinutes,
          stops: f.stops || 0,
          stopCities: f.stopCities || [],
          flightNumbers: f.flightNumber || f.flightNumbers,
          cabin: f.cabin || params.cabin || 'ECONOMY',
          seatsAvailable: f.seatsAvailable,
          baggage: f.baggage,
          fareBasis: f.fareBasis,
          priceBreakdown: f.priceBreakdown,
          fareRules: f.fareRules,
          commissionBreakdown: f.commissionBreakdown,
          segments: mappedSegments,
          rawGdsData: f.rawGdsData
        });
      }
    }

    console.log(`[Search] Received ${allFlights.length} cost-optimized flights from aggregator.`);
    return allFlights;
  } catch (err) {
    console.error('Flights API Error', err);
    throw err;
  }
};

export const searchHotels = async (params: { cityCode: string; checkInDate: string; checkOutDate: string; adults?: number }) => {
  try {
    const res = await axios.get(`${BASE}/api/amadeus/hotels`, { params });
    // REST API returns clean JSON — no transformation needed
    return Array.isArray(res.data) ? res.data : res.data?.data || res.data?.offers || [];
  } catch (err) {
    console.error('Hotels API Error', err);
    throw err;
  }
};

export const searchAmadeusHotels = async (params: { destination: string; checkIn: string; checkOut: string; rooms?: number; adults?: number; page?: number; hotelName?: string }) => {
  try {
    const res = await axios.get(`${BASE}/api/hotels/search`, { params });
    return res.data || { data: [], total: 0, page: 1 };
  } catch (err) {
    console.error('Amadeus API Error', err);
    throw err;
  }
};

// ─── Mock Location Data (fallback) ─────────────────────────────
const MOCK_LOCATIONS = [
  { id: 'RUH', iataCode: 'RUH', name: 'Riyadh King Khalid', address: { cityName: 'Riyadh', countryName: 'Saudi Arabia' }, detailedName: 'King Khalid International Airport, Riyadh' },
  { id: 'JED', iataCode: 'JED', name: 'Jeddah King Abdulaziz', address: { cityName: 'Jeddah', countryName: 'Saudi Arabia' }, detailedName: 'King Abdulaziz International Airport, Jeddah' },
  { id: 'DMM', iataCode: 'DMM', name: 'Dammam King Fahd', address: { cityName: 'Dammam', countryName: 'Saudi Arabia' }, detailedName: 'King Fahd International Airport, Dammam' },
  { id: 'MED', iataCode: 'MED', name: 'Madinah Prince Mohammad', address: { cityName: 'Madinah', countryName: 'Saudi Arabia' }, detailedName: 'Prince Mohammad Bin Abdulaziz Intl, Madinah' },
  { id: 'ULH', iataCode: 'ULH', name: 'AlUla International', address: { cityName: 'AlUla', countryName: 'Saudi Arabia' }, detailedName: 'AlUla International Airport, Saudi Arabia' },
  { id: 'AHB', iataCode: 'AHB', name: 'Abha International', address: { cityName: 'Abha', countryName: 'Saudi Arabia' }, detailedName: 'Abha Regional Airport, Saudi Arabia' },
  { id: 'DXB', iataCode: 'DXB', name: 'Dubai International', address: { cityName: 'Dubai', countryName: 'United Arab Emirates' }, detailedName: 'Dubai International Airport' },
  { id: 'DOH', iataCode: 'DOH', name: 'Doha Hamad', address: { cityName: 'Doha', countryName: 'Qatar' }, detailedName: 'Hamad International Airport, Doha' },
  { id: 'AUH', iataCode: 'AUH', name: 'Abu Dhabi Zayed', address: { cityName: 'Abu Dhabi', countryName: 'United Arab Emirates' }, detailedName: 'Zayed International Airport, Abu Dhabi' },
  { id: 'CAI', iataCode: 'CAI', name: 'Cairo International', address: { cityName: 'Cairo', countryName: 'Egypt' }, detailedName: 'Cairo International Airport' },
  { id: 'LON', iataCode: 'LON', name: 'London', address: { cityName: 'London', countryName: 'United Kingdom' }, detailedName: 'London, United Kingdom' },
  { id: 'LHR', iataCode: 'LHR', name: 'London Heathrow', address: { cityName: 'London', countryName: 'United Kingdom' }, detailedName: 'Heathrow Airport, London' },
  { id: 'LGW', iataCode: 'LGW', name: 'London Gatwick', address: { cityName: 'London', countryName: 'United Kingdom' }, detailedName: 'Gatwick Airport, London' },
  { id: 'JFK', iataCode: 'JFK', name: 'New York JFK', address: { cityName: 'New York', countryName: 'United States' }, detailedName: 'John F. Kennedy International Airport' },
  { id: 'CDG', iataCode: 'CDG', name: 'Paris Charles de Gaulle', address: { cityName: 'Paris', countryName: 'France' }, detailedName: 'Charles de Gaulle Airport' },
  { id: 'IST', iataCode: 'IST', name: 'Istanbul Airport', address: { cityName: 'Istanbul', countryName: 'Turkey' }, detailedName: 'Istanbul Airport' },
  { id: 'AMS', iataCode: 'AMS', name: 'Amsterdam Schiphol', address: { cityName: 'Amsterdam', countryName: 'Netherlands' }, detailedName: 'Amsterdam Airport Schiphol' },
  { id: 'MAN', iataCode: 'MAN', name: 'Manchester', address: { cityName: 'Manchester', countryName: 'United Kingdom' }, detailedName: 'Manchester Airport' },
  { id: 'EWR', iataCode: 'EWR', name: 'New York Newark', address: { cityName: 'New York', countryName: 'United States' }, detailedName: 'Newark Liberty International' },
  { id: 'LAX', iataCode: 'LAX', name: 'Los Angeles', address: { cityName: 'Los Angeles', countryName: 'United States' }, detailedName: 'Los Angeles International Airport' },
  { id: 'SIN', iataCode: 'SIN', name: 'Singapore Changi', address: { cityName: 'Singapore', countryName: 'Singapore' }, detailedName: 'Singapore Changi Airport' },
  { id: 'BOM', iataCode: 'BOM', name: 'Mumbai', address: { cityName: 'Mumbai', countryName: 'India' }, detailedName: 'Chhatrapati Shivaji Maharaj International' },
  { id: 'DEL', iataCode: 'DEL', name: 'Delhi', address: { cityName: 'New Delhi', countryName: 'India' }, detailedName: 'Indira Gandhi International Airport' },
  { id: 'HKG', iataCode: 'HKG', name: 'Hong Kong', address: { cityName: 'Hong Kong', countryName: 'China' }, detailedName: 'Hong Kong International Airport' },
  { id: 'SYD', iataCode: 'SYD', name: 'Sydney', address: { cityName: 'Sydney', countryName: 'Australia' }, detailedName: 'Sydney Kingsford Smith Airport' },
  { id: 'TXL', iataCode: 'BER', name: 'Berlin', address: { cityName: 'Berlin', countryName: 'Germany' }, detailedName: 'Berlin Brandenburg Airport' },
  { id: 'FCO', iataCode: 'FCO', name: 'Rome', address: { cityName: 'Rome', countryName: 'Italy' }, detailedName: 'Leonardo da Vinci International' },
  { id: 'BCN', iataCode: 'BCN', name: 'Barcelona', address: { cityName: 'Barcelona', countryName: 'Spain' }, detailedName: 'Barcelona–El Prat Airport' },
  { id: 'MAD', iataCode: 'MAD', name: 'Madrid', address: { cityName: 'Madrid', countryName: 'Spain' }, detailedName: 'Adolfo Suárez Madrid–Barajas Airport' },
];

function getMockLocations(keyword: string) {
  const q = keyword.toLowerCase();
  return MOCK_LOCATIONS.filter(l =>
    l.name.toLowerCase().includes(q) ||
    l.address.cityName.toLowerCase().includes(q) ||
    l.iataCode.toLowerCase().includes(q) ||
    l.address.countryName.toLowerCase().includes(q)
  );
}

// ─── Hotel Destination Search ───────────────────────────────────
const HOTEL_DESTINATIONS = [
  { city: 'Riyadh', country: 'Saudi Arabia', flag: '🇸🇦', region: 'Middle East', popular: true },
  { city: 'Jeddah', country: 'Saudi Arabia', flag: '🇸🇦', region: 'Middle East', popular: true },
  { city: 'AlUla', country: 'Saudi Arabia', flag: '🇸🇦', region: 'Middle East', popular: true },
  { city: 'Dubai', country: 'UAE', flag: '🇦🇪', region: 'Middle East', popular: true },
  { city: 'London', country: 'United Kingdom', flag: '🇬🇧', region: 'Europe', popular: true },
  { city: 'Istanbul', country: 'Turkey', flag: '🇹🇷', region: 'Europe / Asia', popular: true },
  { city: 'Maldives', country: 'Maldives', flag: '🇲🇻', region: 'Indian Ocean', popular: true },
  { city: 'Doha', country: 'Qatar', flag: '🇶🇦', region: 'Middle East', popular: true },
  { city: 'Paris', country: 'France', flag: '🇫🇷', region: 'Europe', popular: true },
  { city: 'Cairo', country: 'Egypt', flag: '🇪🇬', region: 'Middle East / Africa', popular: true },
  { city: 'New York', country: 'USA', flag: '🇺🇸', region: 'Americas', popular: false },
  { city: 'Bangkok', country: 'Thailand', flag: '🇹🇭', region: 'Southeast Asia', popular: false },
  { city: 'Barcelona', country: 'Spain', flag: '🇪🇸', region: 'Europe', popular: false },
  { city: 'Singapore', country: 'Singapore', flag: '🇸🇬', region: 'Southeast Asia', popular: false },
  { city: 'Rome', country: 'Italy', flag: '🇮🇹', region: 'Europe', popular: false },
  { city: 'Tokyo', country: 'Japan', flag: '🇯🇵', region: 'Asia', popular: false },
  { city: 'Amsterdam', country: 'Netherlands', flag: '🇳🇱', region: 'Europe', popular: false },
  { city: 'Miami', country: 'USA', flag: '🇺🇸', region: 'Americas', popular: false },
  { city: 'Sydney', country: 'Australia', flag: '🇦🇺', region: 'Oceania', popular: false },
  { city: 'Mumbai', country: 'India', flag: '🇮🇳', region: 'South Asia', popular: false },
  { city: 'Bali', country: 'Indonesia', flag: '🇮🇩', region: 'Southeast Asia', popular: false },
  { city: 'Lisbon', country: 'Portugal', flag: '🇵🇹', region: 'Europe', popular: false },
  { city: 'Prague', country: 'Czech Republic', flag: '🇨🇿', region: 'Europe', popular: false },
  { city: 'Vienna', country: 'Austria', flag: '🇦🇹', region: 'Europe', popular: false },
  { city: 'Athens', country: 'Greece', flag: '🇬🇷', region: 'Europe', popular: false },
  { city: 'Antalya', country: 'Turkey', flag: '🇹🇷', region: 'Mediterranean', popular: false },
  { city: 'Phuket', country: 'Thailand', flag: '🇹🇭', region: 'Southeast Asia', popular: false },
  { city: 'Zanzibar', country: 'Tanzania', flag: '🇹🇿', region: 'Africa', popular: false },
  { city: 'Santorini', country: 'Greece', flag: '🇬🇷', region: 'Mediterranean', popular: false },
  { city: 'Marrakech', country: 'Morocco', flag: '🇲🇦', region: 'Africa', popular: false },
  { city: 'Abu Dhabi', country: 'UAE', flag: '🇦🇪', region: 'Middle East', popular: false },
  { city: 'Kuala Lumpur', country: 'Malaysia', flag: '🇲🇾', region: 'Southeast Asia', popular: false },
  { city: 'Florence', country: 'Italy', flag: '🇮🇹', region: 'Europe', popular: false },
];

export const searchHotelDestinations = (keyword: string) => {
  if (!keyword || keyword.length < 1) {
    // Return popular destinations when empty
    return HOTEL_DESTINATIONS.filter(d => d.popular);
  }
  const q = keyword.toLowerCase();
  return HOTEL_DESTINATIONS.filter(d =>
    d.city.toLowerCase().includes(q) ||
    d.country.toLowerCase().includes(q) ||
    d.region.toLowerCase().includes(q)
  ).slice(0, 8);
};

export const searchLocations = async (keyword: string) => {
  try {
    if (!keyword || keyword.length < 2) return [];
    
    // Check if Amadeus search is enabled for locations
    const res = await axios.get(`${BASE}/api/amadeus/locations?keyword=${encodeURIComponent(keyword)}`);
    return res.data?.data || [];
  } catch (error) {
    console.warn('Backend location search failed, falling back to local simulation...');
    return getMockLocations(keyword);
  }
};

export const getCalendarPrices = async (origin: string, destination: string) => {
  try {
    if (!origin || !destination) return {};
    const res = await axios.get(`${BASE}/api/search/calendar-prices`, {
      params: { origin, destination }
    });
    return res.data?.data || {};
  } catch (error) {
    console.error('Failed to fetch calendar prices:', error);
    return {};
  }
};


export const getFlightInspiration = async (origin: string = 'RUH') => {
  try {
    const res = await axios.get(`${BASE}/api/amadeus/inspiration`, { params: { origin } });
    return res.data;
  } catch (err) {
    console.error('Inspiration API Error', err);
    return [];
  }
};

export const getCheapestDeals = async (origin: string = 'RUH') => {
  try {
    const res = await axios.get(`${BASE}/api/amadeus/deals`, { params: { origin } });
    return res.data;
  } catch (err) {
    console.error('Deals API Error', err);
    return [];
  }
};

// ─── Payment Gateway Functions ─────────────────────────────────

export const getPaymentConfig = async (): Promise<{ paypal: boolean; klarna: boolean }> => {
  try {
    const res = await axios.get(`${BASE}/api/payment/config`);
    return res.data;
  } catch (err) {
    console.error('Payment Config Error', err);
    return { paypal: false, klarna: false };
  }
};

export const createPaypalOrder = async (data: {
  amount: string;
  currency: string;
  description?: string;
  returnUrl?: string;
  cancelUrl?: string;
}) => {
  const res = await axios.post(`${BASE}/api/payment/paypal/create-order`, data);
  return res.data;
};

export const capturePaypalOrder = async (orderId: string, payerId?: string | null) => {
  console.log('[API] capturePaypalOrder called for:', orderId, 'with payerId:', payerId);
  const res = await axios.post(`${BASE}/api/payment/paypal/capture-order`, { orderId, payerId });
  return res.data;
};

export const getBookingStatus = async (orderId: string) => {
  const res = await axios.get(`${BASE}/api/payment/booking/${encodeURIComponent(orderId)}`);
  return res.data;
};

export const createKlarnaSession = async (data: {
  locale?: string;
  purchaseCountry?: string;
  purchaseCurrency?: string;
  orderAmount: number;
  orderLines: Array<{
    name: string;
    quantity: number;
    unitPrice: number;
    totalAmount: number;
  }>;
}) => {
  const res = await axios.post(`${BASE}/api/payment/klarna/create-session`, data);
  return res.data;
};

export const createKlarnaOrder = async (data: {
  authorizationToken: string;
  purchaseCountry?: string;
  purchaseCurrency?: string;
  locale?: string;
  orderAmount: number;
  orderLines: Array<{
    name: string;
    quantity: number;
    unitPrice: number;
    totalAmount: number;
  }>;
}) => {
  const res = await axios.post(`${BASE}/api/payment/klarna/create-order`, data);
  return res.data;
};

// ─── Flight Alerts Functions ───────────────────────────────────

export const subscribeFlightAlert = async (data: {
  email: string;
  flightNumber: string;
  departureDate: string;
  passengerName?: string;
}) => {
  const res = await axios.post(`${BASE}/api/alerts/subscribe`, data);
  return res.data;
};

export const unsubscribeFlightAlert = async (email: string, flightNumber: string) => {
  const res = await axios.delete(`${BASE}/api/alerts/unsubscribe`, {
    data: { email, flightNumber },
  });
  return res.data;
};

export const getFlightAlertStatus = async (flightNumber: string) => {
  const res = await axios.get(`${BASE}/api/alerts/status/${encodeURIComponent(flightNumber)}`);
  return res.data;
};

export const getAlertSubscriptions = async (email: string) => {
  const res = await axios.get(`${BASE}/api/alerts/subscriptions/${encodeURIComponent(email)}`);
  return res.data;
};

// ─── Loyalty Points Functions ──────────────────────────────────

export const getLoyaltyBalance = async (email: string) => {
  const res = await axios.get(`${BASE}/api/loyalty/balance/${encodeURIComponent(email)}`);
  return res.data;
};

export const getLoyaltyHistory = async (email: string) => {
  const res = await axios.get(`${BASE}/api/loyalty/history/${encodeURIComponent(email)}`);
  return res.data;
};

export const getLoyaltyTiers = async () => {
  const res = await axios.get(`${BASE}/api/loyalty/tiers`);
  return res.data;
};

export const earnLoyaltyPoints = async (data: {
  email: string;
  passengerName?: string;
  totalAmount: number;
  currency?: string;
  cabinClass: string;
  isRoundTrip: boolean;
  isInternational: boolean;
  origin: string;
  destination: string;
  flightNumber?: string;
  bookingReference?: string;
}) => {
  const res = await axios.post(`${BASE}/api/loyalty/earn`, data);
  return res.data;
};

export const redeemLoyaltyPoints = async (email: string, points: number, description: string) => {
  const res = await axios.post(`${BASE}/api/loyalty/redeem`, { email, points, description });
  return res.data;
};

export const calculateLoyaltyPoints = async (data: {
  totalAmount: number;
  cabinClass: string;
  isRoundTrip: boolean;
  isInternational: boolean;
  origin: string;
  destination: string;
  currentPoints?: number;
}) => {
  const res = await axios.post(`${BASE}/api/loyalty/calculate`, data);
  return res.data;
};

export default {
  sendMessageToAI, analyzeImage, searchFlights, searchHotels, searchAmadeusHotels, searchLocations,
  getFlightInspiration, getCheapestDeals,
  getPaymentConfig, createPaypalOrder, capturePaypalOrder, getBookingStatus,
  createKlarnaSession, createKlarnaOrder,
  subscribeFlightAlert, unsubscribeFlightAlert, getFlightAlertStatus, getAlertSubscriptions,
  getLoyaltyBalance, getLoyaltyHistory, getLoyaltyTiers, earnLoyaltyPoints,
  redeemLoyaltyPoints, calculateLoyaltyPoints,
};