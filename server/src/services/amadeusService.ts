const Amadeus: any = require('amadeus');
import dotenv from 'dotenv';
import * as fs from 'fs';
import * as path from 'path';
import axiosClient from '../utils/axiosClient';

dotenv.config();

const AMADEUS_ENABLED = process.env.AMADEUS_ENABLED === 'true';

function getAmadeusClient() {
  const clientId = process.env.AMADEUS_CLIENT_ID;
  const clientSecret = process.env.AMADEUS_CLIENT_SECRET;
  const username = process.env.AMADEUS_USERNAME;
  const password = process.env.AMADEUS_PASSWORD;
  const host = process.env.AMADEUS_HOST || undefined;

  // Prefer clientId/clientSecret if provided (REST API)
  if (clientId && clientSecret) {
    const opts: any = { clientId, clientSecret };
    // The Amadeus SDK expects hostname: 'test' | 'production' (not a URL)
    const restHost = process.env.AMADEUS_REST_HOST || '';
    if (restHost.includes('production') || restHost.includes('api.amadeus.com')) {
      opts.hostname = 'production';
      console.log('[Amadeus REST] Initializing client with PRODUCTION host');
    } else {
      opts.hostname = 'test';
      console.log('[Amadeus REST] Initializing client with TEST host');
    }
    return new Amadeus(opts);
  }

  // Fallback: some sandbox creds use username/password — map to clientId/clientSecret
  if (username && password) {
    const opts: any = { clientId: username, clientSecret: password };
    if (host) {
      try {
        const u = new URL(host);
        opts.hostname = u.hostname;
        if (u.port) opts.port = u.port;
        opts.ssl = u.protocol === 'https:';
      } catch (e) {
        opts.hostname = host;
      }
    }
    return new Amadeus(opts);
  }

  return null;
}

export const searchFlights = async (params: {
  originLocationCode?: string;
  destinationLocationCode?: string;
  departureDate?: string;
  returnDate?: string;
  adults?: string | number;
  max?: string | number;
}) => {
  try {
    // If Amadeus is disabled, return mock offers immediately
    if (!AMADEUS_ENABLED) {
      const sample = [
        { airline: 'Sample Air', departure: params.departureDate, price: '699', currency: 'USD', duration: '7h 30m', origin: params.originLocationCode, destination: params.destinationLocationCode },
        { airline: 'Example Airlines', departure: params.departureDate, price: '849', currency: 'USD', duration: '8h 10m', origin: params.originLocationCode, destination: params.destinationLocationCode },
        { airline: 'Demo Wings', departure: params.departureDate, price: '1029', currency: 'USD', duration: '7h 50m', origin: params.originLocationCode, destination: params.destinationLocationCode }
      ];
      return sample;
    }

    // Use REST API directly (the SDK has host mismatch issues with test credentials)
    const token = await getAmadeusToken();
    const BASE_URL = getRestBaseUrl();
    const query: any = {
      originLocationCode: params.originLocationCode,
      destinationLocationCode: params.destinationLocationCode,
      departureDate: params.departureDate,
      adults: params.adults || 1,
      max: params.max || 10,
    };
    if (params.returnDate) query.returnDate = params.returnDate;

    console.log(`[Amadeus REST] Searching flights ${params.originLocationCode} -> ${params.destinationLocationCode} on ${params.departureDate}`);
    const res = await axiosClient.get(`${BASE_URL}/v2/shopping/flight-offers`, {
      params: query,
      headers: { Authorization: `Bearer ${token}` },
      timeout: 20000,
    });

    console.log(`[Amadeus REST] Found ${res.data?.data?.length || 0} flight offers`);
    return res.data?.data || [];
  } catch (error: any) {
    const detail = error?.response?.data?.errors?.[0]?.detail || error?.message || error;
    console.error('Amadeus flight search error:', detail);
    throw error;
  }
};

// ─── Direct REST API via axios (bypasses SDK NetworkError) ───
let _tokenCache: { token: string; expiresAt: number } | null = null;

function getRestBaseUrl(): string {
  const host = (process.env.AMADEUS_REST_HOST || '').trim();
  if (host.startsWith('http://') || host.startsWith('https://')) {
    return host.replace(/\/+$/, '');
  }
  if (host === 'production' || host.includes('api.amadeus.com')) {
    return 'https://api.amadeus.com';
  }
  return 'https://test.api.amadeus.com';
}

async function getAmadeusToken(): Promise<string> {
  if (_tokenCache && Date.now() < _tokenCache.expiresAt) return _tokenCache.token;

  const clientId = process.env.AMADEUS_CLIENT_ID;
  const clientSecret = process.env.AMADEUS_CLIENT_SECRET;
  if (!clientId || !clientSecret) throw new Error('Amadeus REST API credentials not configured');

  const baseUrl = getRestBaseUrl();
  const resp = await axiosClient.post(
    `${baseUrl}/v1/security/oauth2/token`,
    `grant_type=client_credentials&client_id=${clientId}&client_secret=${clientSecret}`,
    { headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, timeout: 15000 }
  );

  const token = resp.data.access_token;
  const expiresIn = (resp.data.expires_in || 1799) * 1000;
  _tokenCache = { token, expiresAt: Date.now() + expiresIn - 60000 };
  console.log('[Amadeus REST] Got access token from', baseUrl);
  return token;
}

export const searchHotels = async (params: {
  cityCode?: string;
  checkInDate?: string;
  checkOutDate?: string;
  adults?: string | number;
  radius?: string | number;
  bestRateOnly?: boolean;
  page?: number;
  hotelName?: string;
}) => {
  try {
    const token = await getAmadeusToken();
    const BASE_URL = getRestBaseUrl();
    const headers = { Authorization: `Bearer ${token}` };

    // Step 1: Get hotel IDs by city
    console.log('[Hotels REST] Step 1: Finding hotels in', params.cityCode);
    const listResp = await axiosClient.get(`${BASE_URL}/v1/reference-data/locations/hotels/by-city`, {
      params: { cityCode: params.cityCode, radius: 30, radiusUnit: 'KM' },
      headers,
      timeout: 15000,
    });

    let hotelList = listResp.data?.data || [];
    if (!hotelList.length) {
      console.log('[Hotels REST] No hotels found');
      return { offers: [], total: 0 };
    }

    // Apply specific hotel name filtering if requested
    if (params.hotelName && params.hotelName.trim() !== '') {
      const searchTerm = params.hotelName.toLowerCase().trim();
      hotelList = hotelList.filter((h: any) => h.name?.toLowerCase().includes(searchTerm));
    }

    const totalHotels = hotelList.length;

    // Apply pagination
    const page = params.page || 1;
    const limit = 15;
    const startIndex = (page - 1) * limit;
    const endIndex = startIndex + limit;

    const paginatedHotels = hotelList.slice(startIndex, endIndex);
    const hotelIds = paginatedHotels.map((h: any) => h.hotelId);
    
    console.log(`[Hotels REST] Found ${totalHotels} hotels total. Fetching page ${page} (${hotelIds.length} offers)...`);

    // Step 2: Get offers for those hotels
    try {
      const offersResp = await axiosClient.get(`${BASE_URL}/v3/shopping/hotel-offers`, {
        params: {
          hotelIds: hotelIds.join(','),
          checkInDate: params.checkInDate,
          checkOutDate: params.checkOutDate,
          adults: params.adults || 1,
          currency: 'GBP',
          bestRateOnly: true,
        },
        headers,
        timeout: 30000,
      });

      const offers = offersResp.data?.data || [];
      console.log(`[Hotels REST] Found ${offers.length} hotel offers with prices`);
      return { offers, total: totalHotels };
    } catch (offerErr: any) {
      // If offers search fails, return hotel list with basic info
      const detail = offerErr?.response?.data?.errors?.[0]?.detail || offerErr?.message;
      console.warn('[Hotels REST] Offers failed:', detail, '— returning hotel list');
      
      const fallbackOffers = paginatedHotels.map((h: any) => ({
        hotel: {
          hotelId: h.hotelId,
          name: h.name,
          chainCode: h.chainCode || '',
          address: { cityName: params.cityCode },
          rating: h.rating || '',
        },
        available: true,
      }));
      
      return { offers: fallbackOffers, total: totalHotels };
    }
  } catch (error: any) {
    const detail = error?.response?.data?.errors?.[0]?.detail || error?.message || 'Unknown error';
    console.error('Amadeus hotel search error:', detail);
    throw new Error(detail);
  }
};

// no default export; consumers should use `searchFlights` and `searchHotels`

let airportsCache: any[] | null = null;

function getAirports() {
  if (airportsCache) return airportsCache;
  try {
    const filePath = path.join(process.cwd(), 'src', 'data', 'airports.json');
    if (!fs.existsSync(filePath)) {
      console.warn('[Local Search] airports.json not found at:', filePath);
      return [];
    }
    const rawData = fs.readFileSync(filePath, 'utf-8');
    const parsed = JSON.parse(rawData);
    // Convert to array and filter out airports without IATA codes
    airportsCache = Object.values(parsed).filter((a: any) => a.iata && typeof a.iata === 'string' && a.iata.length === 3);
    console.log(`[Local Search] Loaded ${airportsCache.length} airports with IATA codes into memory.`);
    return airportsCache;
  } catch (err) {
    console.error('[Local Search] Failed to load airports.json:', err);
    airportsCache = [];
    return airportsCache;
  }
}

export const searchLocations = async (keyword: string) => {
  try {
    if (!keyword || keyword.length < 2) return { data: [] };

    const kw = keyword.toLowerCase().trim();
    const allAirports = getAirports();

    // Match priority:
    // 1. Exact IATA match
    // 2. Exact City match
    // 3. City name starts with keyword
    // 4. Airport name contains keyword
    // 5. City contains keyword

    const results = allAirports.map(airport => {
      let score = 0;
      const iata = (airport.iata || '').toLowerCase();
      const city = (airport.city || '').toLowerCase();
      const name = (airport.name || '').toLowerCase();

      if (iata === kw) score = 100;
      else if (city === kw) score = 80;
      else if (city.startsWith(kw)) score = 60;
      else if (name.includes(kw)) score = 40;
      else if (city.includes(kw)) score = 20;

      return { airport, score };
    }).filter(r => r.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, 15); // Return top 15 results

    const formattedData = results.map(r => ({
      id: r.airport.iata,
      iataCode: r.airport.iata,
      name: r.airport.name,
      detailedName: `${r.airport.city}, ${r.airport.country}`,
      address: {
        cityName: r.airport.city,
        countryName: r.airport.country
      }
    }));

    return { data: formattedData };
  } catch (error: any) {
    console.error('Local location search error:', error);
    throw new Error('Local search failed');
  }
};

export const getFlightInspiration = async (origin: string) => {
  try {
    if (!AMADEUS_ENABLED) {
      return [
        { destination: 'PAR', price: { total: '120.00' } },
        { destination: 'DXB', price: { total: '299.00' } },
        { destination: 'MLE', price: { total: '650.00' } },
        { destination: 'TYO', price: { total: '540.00' } }
      ];
    }
    const token = await getAmadeusToken();
    const BASE_URL = getRestBaseUrl();
    const res = await axiosClient.get(`${BASE_URL}/v1/shopping/flight-destinations`, {
      params: { origin, max: 4 },
      headers: { Authorization: `Bearer ${token}` }
    });
    return res.data.data;
  } catch (err: any) {
    const detail = err?.response?.data?.errors?.[0]?.detail || err?.response?.data || err?.message || err;
    console.error('Amadeus flight inspiration error:', detail);
    return [];
  }
};

export const getCheapestDeals = async (origin: string) => {
  try {
    if (!AMADEUS_ENABLED) {
      return [
        { destination: 'NYC', price: { total: '345.00' }, departureDate: '2024-09-12', returnDate: '2024-09-24' },
        { destination: 'ROM', price: { total: '42.00' }, departureDate: '2024-10-05' },
        { destination: 'BKK', price: { total: '410.00' }, departureDate: '2024-11-10', returnDate: '2024-11-25' }
      ];
    }
    const token = await getAmadeusToken();
    const BASE_URL = getRestBaseUrl();
    // Get generic flight offers
    const res = await axiosClient.get(`${BASE_URL}/v1/shopping/flight-offers`, {
      params: { origin, destination: 'ANY', max: 3 }, // Or use inspiration data, but let's try direct offers
      headers: { Authorization: `Bearer ${token}` }
    }).catch(async (e) => {
      // fallback if /flight-offers with ANY destination isn't supported
      const insp = await axiosClient.get(`${BASE_URL}/v1/shopping/flight-destinations`, {
        params: { origin, max: 3 },
        headers: { Authorization: `Bearer ${token}` }
      });
      return insp;
    });

    return res.data?.data || [];
  } catch (err: any) {
    console.error('Amadeus flight deals error:', err?.message || err);
    return [];
  }
};

export const getCalendarPrices = async (origin: string, destination: string) => {
  // 1. Try real Amadeus Calendar Shopping API first (works in production)
  if (AMADEUS_ENABLED) {
    try {
      const token = await getAmadeusToken();
      const BASE_URL = getRestBaseUrl();
      const res = await axiosClient.get(`${BASE_URL}/v1/shopping/flight-dates`, {
        params: { origin, destination },
        headers: { Authorization: `Bearer ${token}` },
        timeout: 8000,
      });

      const prices: Record<string, number> = {};
      if (res.data && res.data.data && res.data.data.length > 0) {
        res.data.data.forEach((item: any) => {
          if (item.departureDate && item.price && item.price.total) {
            prices[item.departureDate] = parseFloat(item.price.total);
          }
        });
        if (Object.keys(prices).length > 0) {
          console.log(`[Calendar] Real prices loaded for ${origin}->${destination}: ${Object.keys(prices).length} dates`);
          return prices;
        }
      }
    } catch (err: any) {
      const detail = err?.response?.data?.errors?.[0]?.detail || err?.message || 'unknown';
      console.warn(`[Calendar] Amadeus flight-dates unavailable (${detail}), using generated prices`);
    }
  }

  // 2. Fallback: Generate realistic route-seeded prices for the next 60 days
  const prices: Record<string, number> = {};
  const seed = (origin.charCodeAt(0) + origin.charCodeAt(1) + origin.charCodeAt(2))
             + (destination.charCodeAt(0) + destination.charCodeAt(1) + destination.charCodeAt(2));

  // Route-based base price: short-haul ~80-200, long-haul ~250-600
  const routeHash = seed % 500;
  const basePrice = 80 + routeHash;

  const today = new Date();
  for (let i = 0; i < 60; i++) {
    const d = new Date(today);
    d.setDate(d.getDate() + i);
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    const dateStr = `${yyyy}-${mm}-${dd}`;

    const dayOfWeek = d.getDay();
    // Weekends are more expensive
    const weekendSurge = (dayOfWeek === 0 || dayOfWeek === 5 || dayOfWeek === 6) ? 1.15 : 1.0;
    // Advance purchase discount for further-out dates
    const advanceDiscount = i < 7 ? 1.25 : (i < 14 ? 1.1 : (i > 30 ? 0.95 : 1.0));
    // Day-specific variation using a deterministic hash
    const dayVariation = 0.85 + (((seed * 31 + d.getDate() * 17 + d.getMonth() * 13) % 30) / 100);

    prices[dateStr] = Math.round(basePrice * weekendSurge * advanceDiscount * dayVariation);
  }

  console.log(`[Calendar] Generated prices for ${origin}->${destination}: ${Object.keys(prices).length} dates`);
  return prices;
};
