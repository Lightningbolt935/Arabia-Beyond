import { Request, Response } from 'express';
import { aggregateFlights } from '../utils/flightAggregator';
import { searchFlights, getCalendarPrices as fetchAmadeusCalendarPrices, searchLocations } from '../services/amadeusService'; 
import { searchFlightsSoap } from '../services/amadeusSoap.service';
import { fetchGalileoFlights } from '../services/galileoService';
import { applyCommissionToFlights } from '../services/commissionService';

/** Resolve a 3-letter IATA code from raw input (handles city names or "City (IATA)"). */
async function resolveIataCode(raw?: string): Promise<string> {
  const value = (raw || '').trim();
  if (!value) return '';
  if (/^[A-Za-z]{3}$/.test(value)) return value.toUpperCase();

  const parenMatch = value.match(/\(([A-Za-z]{3})\)\s*$/);
  if (parenMatch) return parenMatch[1].toUpperCase();

  try {
    const loc = await searchLocations(value);
    const topCode = loc?.data?.[0]?.iataCode;
    if (topCode) return String(topCode).toUpperCase();
  } catch {
    // Fall back to sanitized raw value below
  }
  return value.toUpperCase();
}

export const searchAllFlights = async (req: Request, res: Response) => {
  try {
    const { origin: rawOrigin, destination: rawDestination, departureDate, returnDate, adults, cabin } = req.query;
    const [origin, destination] = await Promise.all([
      resolveIataCode(rawOrigin as string),
      resolveIataCode(rawDestination as string),
    ]);
    const adultCount = Math.max(1, parseInt(adults as string, 10) || 1);

    const galileoConfigured = !!(process.env.TRAVELPORT_ENDPOINT && process.env.TRAVELPORT_USERNAME);

    // 1. Build parallel promises — SOAP (production) + Galileo (if configured) + REST (test, as bonus)
    const promises: Promise<any>[] = [];

    // Amadeus SOAP (production credentials — most reliable)
    promises.push(
      searchFlightsSoap({
        origin,
        destination,
        departureDate: departureDate as string,
        returnDate: returnDate as string,
        adults: String(adultCount),
        cabin: cabin as string || 'ECONOMY',
      }).catch(err => {
        console.error('\n❌ Amadeus SOAP Failed:', err?.message || err);
        return null;
      })
    );

    // Galileo/Travelport (only if credentials exist)
    if (galileoConfigured) {
      promises.push(
        fetchGalileoFlights({
          origin,
          destination,
          departureDate: departureDate as string,
          passengers: adultCount,
          cabin: cabin as string || 'ECONOMY',
        }).catch(err => {
          console.error('\n❌ Galileo API Failed:', err?.message || err);
          return null;
        })
      );
    } else {
      promises.push(Promise.resolve(null));
      console.log('[Search] Galileo not configured — skipping (add GALILEO_URI, GALILEO_USERNAME, GALILEO_PASSWORD, GALILEO_TARGET_BRANCH to .env)');
    }

    // Amadeus REST (test sandbox — bonus results if available)
    promises.push(
      searchFlights({
        originLocationCode: origin,
        destinationLocationCode: destination,
        departureDate: departureDate as string,
        adults: adultCount,
        max: 250
      }).catch(err => {
        console.error('\n❌ Amadeus REST Failed:', err?.message || err);
        return [];
      })
    );

    const [soapResult, galileoResult, restResult] = await Promise.all(promises);

    // 2. Combine SOAP raw data + REST data for Amadeus aggregation
    // SOAP returns the raw parsed XML which flightAggregator expects from Amadeus 
    // REST returns the array directly
    const amadeusRestData = Array.isArray(restResult) ? restResult : [];
    
    // 3. Aggregate REST, SOAP, and Galileo through the normalizer
    let universalFlights = aggregateFlights(amadeusRestData, soapResult, galileoResult, adultCount);

    console.log(`[Search] Aggregated ${universalFlights.length} unique flights from all providers.`);

    // Fallback if all providers return 0 flights (e.g. test sandbox route has no availability)
    const isFallback = universalFlights.length === 0;
    if (isFallback) {
      console.log(`[Search] Providers returned 0 flights — using route-seeded fallback flights for ${origin}->${destination}`);
      universalFlights = generateFallbackFlights(origin, destination, departureDate as string);
    }

    // 4. Apply multi-tiered commission engine (flat + route + carrier + external fee)
    universalFlights = await applyCommissionToFlights(universalFlights);

    console.log(`[Commission] Applied markups to ${universalFlights.length} flights.`);

    // 5. Send combined, best-cost deduplicated data to the frontend
    res.json({
      success: true,
      isFallback,
      results: universalFlights.length,
      data: universalFlights,
      errors: {
        ...(!galileoConfigured && { galileo: 'Credentials not configured' })
      }
    });

  } catch (error) {
    console.error('Unified Search Error:', error);
    res.status(500).json({ error: 'Failed to search flights' });
  }
};

// ─── Fallback flight generator for when GDS APIs are unavailable ───
function generateFallbackFlights(origin: string, destination: string, departureDate: string): any[] {
  const airlines = [
    { code: '6E', name: 'IndiGo' },
    { code: 'AI', name: 'Air India' },
    { code: 'UK', name: 'Vistara' },
    { code: 'SG', name: 'SpiceJet' },
    { code: 'QP', name: 'Akasa Air' },
    { code: 'BA', name: 'British Airways' },
    { code: 'EK', name: 'Emirates' },
    { code: 'QR', name: 'Qatar Airways' },
    { code: 'LH', name: 'Lufthansa' },
    { code: 'AF', name: 'Air France' },
  ];

  const seed = (origin || 'XX').charCodeAt(0) + (origin || 'XX').charCodeAt(1) 
             + (destination || 'YY').charCodeAt(0) + (destination || 'YY').charCodeAt(1);
  const basePrice = 80 + (seed % 400);

  // Pick 6-8 airlines based on route seed
  const count = 6 + (seed % 3);
  const selectedAirlines = [];
  for (let i = 0; i < count; i++) {
    selectedAirlines.push(airlines[(seed + i * 7) % airlines.length]);
  }

  return selectedAirlines.map((airline, idx) => {
    const depHour = 5 + ((seed + idx * 3) % 17); // 05:00 to 22:00
    const depMin = (idx * 17) % 60;
    const durationMins = 90 + ((seed + idx * 11) % 360); // 1.5h to 7.5h
    const arrivalTotalMins = depHour * 60 + depMin + durationMins;
    const arrHour = Math.floor(arrivalTotalMins / 60) % 24;
    const arrMin = arrivalTotalMins % 60;

    const priceMult = 0.75 + ((seed * 13 + idx * 31) % 50) / 100; // 0.75 to 1.25
    const stops = idx < 3 ? 0 : (idx < 5 ? 1 : (seed + idx) % 2);
    const stopCities = stops > 0 ? ['DEL', 'BOM', 'DOH', 'DXB', 'SIN'][(seed + idx) % 5] : null;

    const depTimeStr = `${departureDate}T${String(depHour).padStart(2, '0')}:${String(depMin).padStart(2, '0')}:00`;
    const arrTimeStr = `${departureDate}T${String(arrHour).padStart(2, '0')}:${String(arrMin).padStart(2, '0')}:00`;
    const flightNum = `${airline.code}${100 + ((seed + idx * 7) % 900)}`;

    return {
      id: `FALLBACK-${airline.code}-${idx}`,
      source: 'AMADEUS',
      isFallback: true,
      airlineCode: airline.code,
      flightNumber: flightNum,
      origin: origin,
      destination: destination,
      departureTime: depTimeStr,
      arrivalTime: arrTimeStr,
      durationMinutes: durationMins,
      price: Math.round(basePrice * priceMult),
      currency: 'GBP',
      stops: stops,
      stopCities: stopCities ? [stopCities] : [],
      segments: [{
        carrier: airline.code,
        flightNumber: flightNum.replace(airline.code, ''),
        departureTime: depTimeStr,
        arrivalTime: arrTimeStr,
        origin: origin,
        destination: destination,
      }]
    };
  }).sort((a, b) => a.price - b.price);
}

export const getCalendarPrices = async (req: Request, res: Response) => {
  try {
    const { origin, destination } = req.query;
    if (!origin || !destination) {
      return res.status(400).json({ error: 'Origin and destination are required' });
    }
    
    const prices = await fetchAmadeusCalendarPrices(origin as string, destination as string);
    res.json({ success: true, data: prices });
  } catch (error) {
    console.error('Calendar Prices Error:', error);
    res.status(500).json({ error: 'Failed to fetch calendar prices' });
  }
};
