// Define the Universal Flight Object that your frontend/AI expects
export interface UniversalFlight {
  id: string;              // Unique identifier or booking token
  source: 'AMADEUS' | 'GALILEO';
  airlineCode: string;
  flightNumber: string;
  origin: string;
  destination: string;
  departureTime: string;   // ISO String
  arrivalTime: string;     // ISO String
  durationMinutes: number;
  price: number;
  currency: string;
  stops: number;
  stopCities: string[];
  segments: any[];
  cabin?: string;
  seatsAvailable?: number;
  baggage?: string;
  fareBasis?: string;
  priceBreakdown?: {
    basePrice?: string;
    taxes?: string;
    taxItems?: { category: string; amount: string }[];
  };
  fareRules?: {
    refundable?: boolean;
    changePenalty?: string;
    cancelPenalty?: string;
    latestTicketingTime?: string;
  };
  isFallback?: boolean;
  rawGdsData?: any;        // Keep the original data for checkout routing later
}

/** Divide a GDS currency+amount string like "GBP1054.00" by passenger count. */
function divideGdsAmount(amountStr: string | undefined, divisor: number): string | undefined {
  if (!amountStr) return undefined;
  const currency = amountStr.replace(/[^a-zA-Z]/g, '');
  const numeric = parseFloat(amountStr.replace(/[a-zA-Z]/g, ''));
  if (Number.isNaN(numeric)) return amountStr;
  const scaled = (numeric / Math.max(1, divisor)).toFixed(2);
  return currency ? `${currency}${scaled}` : scaled;
}

/** Format duration between consecutive flight segments as a layover label. */
function attachSegmentLayovers(segments: any[]): void {
  for (let i = 0; i < segments.length - 1; i++) {
    const arr = segments[i]?.arrivalTime ? new Date(segments[i].arrivalTime).getTime() : NaN;
    const dep = segments[i + 1]?.departureTime ? new Date(segments[i + 1].departureTime).getTime() : NaN;
    if (!Number.isNaN(arr) && !Number.isNaN(dep) && dep > arr) {
      const mins = Math.round((dep - arr) / 60000);
      const h = Math.floor(mins / 60);
      const m = mins % 60;
      segments[i + 1].layover = h > 0 ? `${h}h ${m}m` : `${m}m`;
    }
  }
}

/** Format a Travelport penalty object into a concise readable string. */
function formatGalileoPenalty(penalty: any): string | undefined {
  if (!penalty) return undefined;
  const p = Array.isArray(penalty) ? penalty[0] : penalty;
  const val = p?.['air:Amount'] || (p?.['air:Percentage'] ? `${p['air:Percentage']}%` : undefined);
  const when = p?.PenaltyApplies;
  if (val && when) return `${val} (${when})`;
  return val || when;
}

/** Build a Map from Key to item for Travelport reference lists. */
function indexByKey(items: any): Map<string, any> {
  const map = new Map<string, any>();
  const arr = Array.isArray(items) ? items : (items ? [items] : []);
  arr.forEach((item: any) => {
    if (item?.Key) map.set(item.Key, item);
  });
  return map;
}

// 1. Map Amadeus JSON to Universal Format
export const normalizeAmadeusData = (amadeusData: any[], adults: number = 1): UniversalFlight[] => {
  if (!amadeusData || !Array.isArray(amadeusData)) return [];

  return amadeusData.map((flight) => {
    const itineraries = flight.itineraries || [];
    const firstItinerary = itineraries[0] || {};
    const segments = firstItinerary.segments || [];
    const firstSegment = segments[0] || { departure: {}, arrival: {} }; 
    const lastSegment = segments[segments.length - 1] || firstSegment;

    const stopCities = segments.slice(0, -1).map((s: any) => s.arrival?.iataCode).filter(Boolean);

    const mappedSegments = segments.map((s: any) => ({
      carrier: s.carrierCode,
      flightNumber: s.number,
      aircraft: s.aircraft?.code,
      departureTime: s.departure?.at,
      arrivalTime: s.arrival?.at,
      origin: s.departure?.iataCode,
      destination: s.arrival?.iataCode,
      duration: s.duration,
      originTerminal: s.departure?.terminal,
      destinationTerminal: s.arrival?.terminal
    }));
    attachSegmentLayovers(mappedSegments);
    
    return {
      id: flight.id || `AMA-${Math.random().toString(36).substring(7)}`,
      source: 'AMADEUS',
      airlineCode: firstSegment.carrierCode || 'XX',
      flightNumber: mappedSegments.map((s: any) => s.flightNumber).join(', '),
      origin: firstSegment.departure?.iataCode || '',
      destination: lastSegment.arrival?.iataCode || '',
      departureTime: firstSegment.departure?.at || '',
      arrivalTime: lastSegment.arrival?.at || '',
      // Parse ISO 8601 duration (e.g., PT2H30M) into minutes for easy sorting
      durationMinutes: parseIsoDurationToMinutes(firstItinerary.duration || ''),
      // IMPORTANT: Amadeus returns TOTAL price for all passengers. Divide by adults for 'Per Person' price.
      price: parseFloat(flight.price?.total || '0') / adults,
      currency: flight.price?.currency || 'GBP',
      stops: Math.max(0, segments.length - 1),
      stopCities,
      segments: mappedSegments,
      rawGdsData: flight
    };
  });
};

/** Convert normalized Galileo segments + pricing into a UniversalFlight offer. */
function buildGalileoOffer(params: {
  id: string;
  airlineCode?: string;
  totalPrice?: string;
  journeySegments: any[];
  flightDetailsMap: Map<string, any>;
  adults: number;
  durationMinutes?: number;
  cabin?: string;
  seatsAvailable?: number;
  baggage?: string;
  fareBasis?: string;
  priceBreakdown?: UniversalFlight['priceBreakdown'];
  fareRules?: UniversalFlight['fareRules'];
  rawGdsData: any;
}): UniversalFlight | null {
  const { journeySegments, flightDetailsMap, adults, rawGdsData } = params;
  if (journeySegments.length === 0) return null;

  const firstSegment = journeySegments[0];
  const lastSegment = journeySegments[journeySegments.length - 1];
  const stopCities = journeySegments.slice(0, -1).map((s: any) => s.Destination).filter(Boolean);

  const mappedSegments = journeySegments.map((s: any) => {
    const fdRefKey = s?.['air:FlightDetailsRef']?.Key;
    const fd = fdRefKey ? flightDetailsMap.get(fdRefKey) : undefined;
    const flightMins = parseInt(s.FlightTime || fd?.FlightTime || '0', 10);
    return {
      carrier: s.Carrier,
      flightNumber: s.FlightNumber,
      aircraft: s.Equipment || fd?.Equipment,
      departureTime: s.DepartureTime || fd?.DepartureTime,
      arrivalTime: s.ArrivalTime || fd?.ArrivalTime,
      origin: s.Origin || fd?.Origin,
      destination: s.Destination || fd?.Destination,
      duration: flightMins ? `${Math.floor(flightMins / 60)}h ${flightMins % 60}m` : '',
      originTerminal: fd?.OriginTerminal || s.OriginTerminal,
      destinationTerminal: fd?.DestinationTerminal || s.DestinationTerminal,
      cabin: params.cabin,
    };
  });
  attachSegmentLayovers(mappedSegments);

  let totalDuration = params.durationMinutes || 0;
  if (!totalDuration && firstSegment.DepartureTime && lastSegment.ArrivalTime) {
    const diffMs = new Date(lastSegment.ArrivalTime).getTime() - new Date(firstSegment.DepartureTime).getTime();
    if (!Number.isNaN(diffMs)) totalDuration = Math.max(0, Math.round(diffMs / 60000));
  }
  if (!totalDuration) {
    totalDuration = journeySegments.reduce((acc: number, s: any) => acc + parseInt(s.FlightTime || '0', 10), 0);
  }

  return {
    id: params.id,
    source: 'GALILEO',
    airlineCode: params.airlineCode || firstSegment.Carrier || 'XX',
    flightNumber: mappedSegments.map((s: any) => s.flightNumber).join(', '),
    origin: firstSegment.Origin || '',
    destination: lastSegment.Destination || '',
    departureTime: firstSegment.DepartureTime || '',
    arrivalTime: lastSegment.ArrivalTime || '',
    durationMinutes: totalDuration,
    // Travelport prices look like "GBP450.00"; divide by adults for per-person pricing.
    price: parseFloat(params.totalPrice?.replace(/[a-zA-Z]/g, '') || '0') / adults,
    currency: params.totalPrice?.replace(/[^a-zA-Z]/g, '') || 'GBP',
    stops: Math.max(0, journeySegments.length - 1),
    stopCities,
    segments: mappedSegments,
    cabin: params.cabin,
    seatsAvailable: params.seatsAvailable,
    baggage: params.baggage,
    fareBasis: params.fareBasis,
    priceBreakdown: params.priceBreakdown,
    fareRules: params.fareRules,
    rawGdsData
  };
}

// 2. Map Galileo JSON to Universal Format
export const normalizeGalileoData = (galileoData: any, adults: number = 1): UniversalFlight[] => {
  if (!galileoData) return [];

  const segmentMap = indexByKey(galileoData?.['air:AirSegmentList']?.['air:AirSegment']);
  const flightDetailsMap = indexByKey(galileoData?.['air:FlightDetailsList']?.['air:FlightDetails']);
  const fareInfoMap = indexByKey(galileoData?.['air:FareInfoList']?.['air:FareInfo']);

  const flights: UniversalFlight[] = [];

  // Format A: Travelport AirPricingSolution
  const pricingSolutions = galileoData?.['air:AirPricingSolution'];
  if (pricingSolutions) {
    const solutionsArray = Array.isArray(pricingSolutions) ? pricingSolutions : [pricingSolutions];
    solutionsArray.forEach((solution: any) => {
      let journeySegments: any[] = [];
      const journeys = solution['air:Journey'];
      const firstJourney = Array.isArray(journeys) ? journeys[0] : journeys;

      if (solution['air:AirSegment']) {
        const segs = solution['air:AirSegment'];
        journeySegments = Array.isArray(segs) ? segs : [segs];
      } else {
        const segmentRefs = firstJourney?.['air:AirSegmentRef'];
        if (segmentRefs) {
          const refsArray = Array.isArray(segmentRefs) ? segmentRefs : [segmentRefs];
          journeySegments = refsArray.map((ref: any) => segmentMap.get(ref.Key)).filter(Boolean);
        }
      }

      const offer = buildGalileoOffer({
        id: solution.Key || `GAL-${Math.random().toString(36).substring(7)}`,
        totalPrice: solution.TotalPrice,
        journeySegments,
        flightDetailsMap,
        adults,
        durationMinutes: firstJourney?.TravelTime ? parseIsoDurationToMinutes(firstJourney.TravelTime) : 0,
        rawGdsData: solution
      });
      if (offer) flights.push(offer);
    });
  }

  // Format B: Travelport AirPricePointList
  const pricePointList = galileoData?.['air:AirPricePointList']?.['air:AirPricePoint'];
  if (pricePointList) {
    const pricePoints = Array.isArray(pricePointList) ? pricePointList : [pricePointList];
    pricePoints.forEach((pp: any) => {
      const pricingInfos = Array.isArray(pp['air:AirPricingInfo'])
        ? pp['air:AirPricingInfo']
        : (pp['air:AirPricingInfo'] ? [pp['air:AirPricingInfo']] : []);

      pricingInfos.forEach((info: any) => {
        const taxList = Array.isArray(info['air:TaxInfo']) ? info['air:TaxInfo'] : (info['air:TaxInfo'] ? [info['air:TaxInfo']] : []);
        const priceBreakdown: UniversalFlight['priceBreakdown'] = {
          basePrice: divideGdsAmount(pp.ApproximateBasePrice || pp.BasePrice, adults),
          taxes: divideGdsAmount(pp.ApproximateTaxes || pp.Taxes, adults),
          taxItems: taxList.map((t: any) => ({ category: t.Category, amount: t.Amount })).filter((t: any) => t.category && t.amount),
        };
        const fareRules: UniversalFlight['fareRules'] = {
          refundable: info.Refundable === 'true' ? true : (info.Refundable === 'false' ? false : undefined),
          changePenalty: formatGalileoPenalty(info['air:ChangePenalty']),
          cancelPenalty: formatGalileoPenalty(info['air:CancelPenalty']),
          latestTicketingTime: info.LatestTicketingTime,
        };

        const flightOpts = info['air:FlightOptionsList']?.['air:FlightOption'];
        const optList = Array.isArray(flightOpts) ? flightOpts : (flightOpts ? [flightOpts] : []);

        optList.forEach((flightOpt: any) => {
          const options = Array.isArray(flightOpt['air:Option'])
            ? flightOpt['air:Option']
            : (flightOpt['air:Option'] ? [flightOpt['air:Option']] : []);

          options.forEach((opt: any, optIdx: number) => {
            const bookingInfos = Array.isArray(opt['air:BookingInfo'])
              ? opt['air:BookingInfo']
              : (opt['air:BookingInfo'] ? [opt['air:BookingInfo']] : []);
            const journeySegments = bookingInfos.map((b: any) => segmentMap.get(b.SegmentRef)).filter(Boolean);

            const firstBooking = bookingInfos[0];
            const seatCounts = bookingInfos
              .map((b: any) => parseInt(b.BookingCount || '0', 10))
              .filter((n: number) => !Number.isNaN(n) && n > 0);
            const fareInfo = firstBooking?.FareInfoRef ? fareInfoMap.get(firstBooking.FareInfoRef) : undefined;
            const bag = fareInfo?.['air:BaggageAllowance'];
            const rawUnit = bag?.['air:MaxWeight']?.Unit;
            const unitLabel = rawUnit === 'Kilograms' ? ' kg' : (rawUnit || 'kg');
            const baggage = bag?.['air:NumberOfPieces']
              ? `${bag['air:NumberOfPieces']} checked bag(s)`
              : (bag?.['air:MaxWeight']?.Value ? `${bag['air:MaxWeight'].Value}${unitLabel}` : undefined);

            const offer = buildGalileoOffer({
              id: pp.Key ? `${pp.Key}-${opt.Key || optIdx}` : `GAL-${Math.random().toString(36).substring(7)}`,
              airlineCode: info.PlatingCarrier,
              totalPrice: pp.TotalPrice,
              journeySegments,
              flightDetailsMap,
              adults,
              cabin: firstBooking?.CabinClass,
              seatsAvailable: seatCounts.length > 0 ? Math.min(...seatCounts) : undefined,
              baggage,
              fareBasis: fareInfo?.FareBasis,
              priceBreakdown,
              fareRules,
              rawGdsData: pp
            });
            if (offer) flights.push(offer);
          });
        });
      });
    });
  }

  return flights;
};

// 3. Map Amadeus SOAP JSON-parsed XML to Universal Format
export const normalizeAmadeusSoapData = (soapRaw: any, adults: number = 1): UniversalFlight[] => {
  try {
    if (Array.isArray(soapRaw)) return soapRaw; // Already transformed?

    const envelope = soapRaw?.['soapenv:Envelope'];
    const body = envelope?.['soapenv:Body'];
    const reply = body?.['Fare_MasterPricerTravelBoardSearchReply'];
    if (!reply) return [];

    const airlineMap: Record<string, string> = {};
    const companyTexts = reply.companyIdText;
    if (companyTexts) {
      const list = Array.isArray(companyTexts) ? companyTexts : [companyTexts];
      for (const c of list) {
        const id = c.companyId?.marketingCarrier || c.companyId?.operatingCarrier;
        if (id) airlineMap[id] = c.companyName?.companyShortName || id;
      }
    }

    const flightIdx = reply.flightIndex;
    const flightList = flightIdx ? (Array.isArray(flightIdx) ? flightIdx : [flightIdx]) : [];
    const segmentGroups: Record<string, any[]> = {};
    const flightGroupByRef: Record<string, Record<string, any>> = {};
    for (const fi of flightList) {
      const segRef = fi.requestedSegmentRef?.segRef;
      const groups = fi.groupOfFlights;
      if (segRef && groups) {
        const groupList = Array.isArray(groups) ? groups : [groups];
        segmentGroups[segRef] = groupList;
        flightGroupByRef[segRef] = {};
        for (const g of groupList) {
          const proposals = g.propFlightGrDetail?.flightProposal;
          const propList = proposals ? (Array.isArray(proposals) ? proposals : [proposals]) : [];
          const refProp = propList.find((p: any) => !p.unitQualifier);
          if (refProp?.ref) flightGroupByRef[segRef][refProp.ref] = g;
        }
      }
    }

    const availableSegRefs = Object.keys(segmentGroups);
    const recs = reply.recommendation;
    if (!recs) return [];
    const recList = Array.isArray(recs) ? recs : [recs];
    const offers: UniversalFlight[] = [];

    const formatTime = (raw: string) => (!raw || raw.length < 4) ? raw || '' : `${raw.slice(0, 2)}:${raw.slice(2, 4)}`;
    const formatDate = (raw: string) => (!raw || raw.length < 6) ? raw || '' : `20${raw.slice(4, 6)}-${raw.slice(2, 4)}-${raw.slice(0, 2)}`;
    const eftToMinutes = (eft: string) => {
      if (!eft) return 0;
      const str = eft.trim();
      if (str.length <= 2) return parseInt(str, 10);
      return (parseInt(str.slice(0, -2), 10) || 0) * 60 + (parseInt(str.slice(-2), 10) || 0);
    };

    for (const rec of recList) {
      const priceInfo = rec.recPriceInfo?.monetaryDetail;
      let price = 0;
      let currency = 'GBP';
      if (priceInfo) {
        const details = Array.isArray(priceInfo) ? priceInfo : [priceInfo];
        const total = details[0];
        if (total) {
          price = parseFloat(total.amount || '0') / adults;
          currency = total.currency || 'GBP';
        }
      }

      const segFlightRef = rec.segmentFlightRef;
      const sfRefs = segFlightRef ? (Array.isArray(segFlightRef) ? segFlightRef : [segFlightRef]) : [];
      let totalDurationMinutes = 0;
      let totalStops = 0;
      const allSegments: any[] = [];
      const allFlightNums: string[] = [];
      const allStopCities: string[] = [];
      let primaryCarrier = '';

      for (let sfIdx = 0; sfIdx < sfRefs.length; sfIdx++) {
        const sf = sfRefs[sfIdx];
        const refDetails = sf.referencingDetail;
        const refs = refDetails ? (Array.isArray(refDetails) ? refDetails : [refDetails]) : [];
        const segRefDetail = refs.find((r: any) => r.refQualifier === 'S');
        const flightGroupRef = segRefDetail ? segRefDetail.refNumber : '';

        let matchedSegRef = availableSegRefs[sfIdx] || availableSegRefs[0];
        let flightGroup: any = null;
        if (matchedSegRef && flightGroupRef) {
          flightGroup = flightGroupByRef[matchedSegRef]?.[flightGroupRef];
        }
        if (!flightGroup && matchedSegRef) {
          const groups = segmentGroups[matchedSegRef] || [];
          if (flightGroupRef) flightGroup = groups[Number(flightGroupRef) - 1];
        }
        if (!flightGroup) continue;

        const proposals = flightGroup.propFlightGrDetail?.flightProposal;
        const propList = proposals ? (Array.isArray(proposals) ? proposals : [proposals]) : [];
        const eftProp = propList.find((p: any) => p.unitQualifier === 'EFT');
        const carrierProp = propList.find((p: any) => p.unitQualifier === 'MCX');
        let durationMinutes = eftProp ? eftToMinutes(eftProp.ref) : 0;
        if (sfIdx === 0) primaryCarrier = carrierProp?.ref || '';

        const details = flightGroup.flightDetails;
        const detailList = details ? (Array.isArray(details) ? details : [details]) : [];

        totalDurationMinutes += durationMinutes;
        totalStops += Math.max(0, detailList.length - 1);

        for (let i = 0; i < detailList.length; i++) {
          const fi = detailList[i].flightInformation;
          if (!fi) continue;
          const locs = fi.location ? (Array.isArray(fi.location) ? fi.location : [fi.location]) : [];
          const dDate = formatDate(fi.productDateTime?.dateOfDeparture || '');
          const dTime = formatTime(fi.productDateTime?.timeOfDeparture || '');
          const aDate = formatDate(fi.productDateTime?.dateOfArrival || '');
          const aTime = formatTime(fi.productDateTime?.timeOfArrival || '');

          const seg = {
            departureTime: dDate && dTime ? `${dDate}T${dTime}:00` : '',
            arrivalTime: aDate && aTime ? `${aDate}T${aTime}:00` : '',
            origin: locs[0]?.locationId || '',
            originTerminal: locs[0]?.terminal || '',
            destination: locs[locs.length - 1]?.locationId || '',
            destinationTerminal: locs[locs.length - 1]?.terminal || '',
            carrier: fi.companyId?.marketingCarrier || '',
            flightNumber: fi.flightOrtrainNumber || '',
            aircraft: fi.productDetail?.equipmentType || '',
          };
          allSegments.push(seg);
          allFlightNums.push(`${seg.carrier}${seg.flightNumber}`);
          if (i < detailList.length - 1) allStopCities.push(seg.destination);
        }
      }

      if (allSegments.length === 0) continue;
      attachSegmentLayovers(allSegments);

      const firstSeg = allSegments[0];
      const lastOutbound = allSegments.find((_, i) => i === allSegments.length - 1 || sfRefs.length > 1 && i >= allSegments.length / 2) || allSegments[allSegments.length - 1];

      offers.push({
        id: `AMA-SOAP-${Math.random().toString(36).substring(7)}`,
        source: 'AMADEUS',
        airlineCode: primaryCarrier || firstSeg.carrier || 'XX',
        flightNumber: Array.from(new Set(allFlightNums)).join(', '),
        origin: firstSeg.origin || '',
        destination: lastOutbound.destination || '',
        departureTime: firstSeg.departureTime || '',
        arrivalTime: lastOutbound.arrivalTime || '',
        durationMinutes: totalDurationMinutes,
        price,
        currency,
        stops: totalStops,
        stopCities: allStopCities,
        segments: allSegments,
        rawGdsData: rec
      });
    }
    return offers;
  } catch (err) {
    console.error('[SOAP Transform Error]', err);
    return [];
  }
};

// 4. Merge, Deduplicate, and Sort
export const aggregateFlights = (amadeusRaw: any[], amadeusSoapRaw: any, galileoRaw: any, adults: number = 1): UniversalFlight[] => {
  const amadeusFlights = normalizeAmadeusData(amadeusRaw, adults);
  const amadeusSoapFlights = normalizeAmadeusSoapData(amadeusSoapRaw, adults);
  const galileoFlights = normalizeGalileoData(galileoRaw, adults);

  // Combine arrays
  const allFlights = [...amadeusSoapFlights, ...amadeusFlights, ...galileoFlights];

  // Deduplicate: Keep the cheapest flight for the same route, airline, and departure time
  const flightMap = new Map<string, UniversalFlight>();

  allFlights.forEach(flight => {
    // Added flight.stops to the unique key so we don't accidentally merge a direct flight with a 1-stop flight
    const key = `${flight.airlineCode}-${flight.flightNumber}-${flight.origin}-${flight.destination}-${flight.departureTime}-${flight.stops}`;
    
    if (flightMap.has(key)) {
      const existing = flightMap.get(key)!;
      if (flight.price < existing.price) {
        flightMap.set(key, flight);
      }
    } else {
      flightMap.set(key, flight);
    }
  });

  const uniqueFlights = Array.from(flightMap.values());

  // Sort by price (cheapest first)
  uniqueFlights.sort((a, b) => a.price - b.price);

  return uniqueFlights;
};

// Helper function for Amadeus Durations
const parseIsoDurationToMinutes = (duration: string): number => {
  if (!duration) return 0;
  const match = duration.match(/PT(?:(\d+)H)?(?:(\d+)M)?/);
  if (!match) return 0;
  const hours = parseInt(match[1] || '0', 10);
  const minutes = parseInt(match[2] || '0', 10);
  return hours * 60 + minutes;
};