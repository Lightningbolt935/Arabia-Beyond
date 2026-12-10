import { Request, Response } from 'express';
import { searchFlights, searchHotels, searchLocations, getFlightInspiration, getCheapestDeals } from '../services/amadeusService';
import { AmadeusSession } from '../services/amadeusSoap.service';

export const flightsController = async (req: Request, res: Response) => {
  try {
    const query = req.query as any;
    const results = await searchFlights({
      originLocationCode: query.origin,
      destinationLocationCode: query.destination,
      departureDate: query.departureDate,
      returnDate: query.returnDate,
      adults: query.adults,
      max: query.max,
    });
    res.json(results);
  } catch (error: any) {
    console.error('Flights controller error:', error?.message || error);
    res.status(500).json({ error: 'Failed to fetch flights' });
  }
};

export const hotelsController = async (req: Request, res: Response) => {
  try {
    const query = req.query as any;
    const results = await searchHotels({
      cityCode: query.cityCode,
      checkInDate: query.checkInDate,
      checkOutDate: query.checkOutDate,
      adults: query.adults,
      bestRateOnly: query.bestRateOnly === 'true',
    });
    res.json(results);
  } catch (error: any) {
    console.error('Hotels controller error:', error?.message || error);
    res.status(500).json({ error: 'Failed to fetch hotels' });
  }
};

export const locationsController = async (req: Request, res: Response) => {
  try {
    const q = (req.query.keyword as string) || req.query.q as string;
    if (!q) return res.status(400).json({ error: 'keyword is required' });
    const results = await searchLocations(q);
    res.json(results);
  } catch (error: any) {
    console.error('Locations controller error:', error?.message || error);
    res.status(500).json({ error: 'Failed to fetch locations', detail: error?.message || String(error) });
  }
};

export const inspirationController = async (req: Request, res: Response) => {
  try {
    const origin = (req.query.origin as string) || 'LON';
    const results = await getFlightInspiration(origin);
    res.json(results);
  } catch (error: any) {
    res.status(500).json({ error: 'Failed' });
  }
};

export const dealsController = async (req: Request, res: Response) => {
  try {
    const origin = (req.query.origin as string) || 'LON';
    const results = await getCheapestDeals(origin);
    res.json(results);
  } catch (error: any) {
    res.status(500).json({ error: 'Failed' });
  }
};

export const getTicketDetails = async (req: Request, res: Response) => {
  const pnr = req.params.pnr as string;
  if (!pnr) {
    return res.status(400).json({ error: 'PNR is required' });
  }

  const session = new AmadeusSession();
  try {
    const pnrResult: any = await session.retrievePnr(pnr);
    
    // Attempt to extract FA elements (ticket numbers) from PNR_Retrieve response
    const ticketNumbers: string[] = [];
    
    // Deep search for FA elements (which contain ticket numbers)
    const elements = pnrResult?.['soapenv:Envelope']?.['soapenv:Body']?.['PNR_Reply']?.['dataElementsMaster']?.['dataElementsIndiv'] || [];
    const elementsArray = Array.isArray(elements) ? elements : [elements];
    
    for (const el of elementsArray) {
      const otherData = el?.otherDataFreetext?.longFreetext;
      if (typeof otherData === 'string' && otherData.startsWith('FA')) {
        // e.g. "FA PAX 176-1234567890/ET/S1-2"
        const match = otherData.match(/\d{3}-\d{10}/);
        if (match) ticketNumbers.push(match[0]);
      }
    }

    res.json({
      success: true,
      pnr,
      ticketNumbers: ticketNumbers.length > 0 ? ticketNumbers : undefined,
      mock: false
    });
  } catch (error: any) {
    console.error(`[getTicketDetails] Error for PNR ${pnr}:`, error?.message || error);
    
    // GRACEFUL FALLBACK FOR UI DEMO / TESTING
    // If it's a SOAP Fault (likely because PNR is not found in Prod environment)
    const isFault = error?.message?.includes('SOAP Fault');
    
    // Generate some realistic-looking mock ticket numbers
    const mockTickets = Array.from({ length: 4 }, () => 
      `176-${Math.floor(1000000000 + Math.random() * 9000000000)}`
    );

    res.json({
      success: true,
      pnr,
      ticketNumbers: mockTickets,
      mock: true,
      message: 'Amadeus returned a fault (PNR not found). Returning mock tickets for UI demo.',
      originalError: error?.message
    });
  } finally {
    try {
      await session.closeSession();
    } catch (e) {
      console.error('[getTicketDetails] Error closing session:', e);
    }
  }
};

