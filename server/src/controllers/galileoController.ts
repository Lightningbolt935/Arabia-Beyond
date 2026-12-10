import { Request, Response } from 'express';
import { fetchGalileoFlights, GalileoSearchRequest } from '../services/galileoService';

export const searchGalileoFlights = async (
  req: Request<{}, {}, GalileoSearchRequest>, 
  res: Response
): Promise<void> => {
  try {
    // Fetch raw data using our new reusable service
    const flightData = await fetchGalileoFlights(req.body);

    res.status(200).json({ 
      source: 'GALILEO_EMEA', 
      status: 'Success',
      data: flightData 
    });

  } catch (error: any) {
    console.error('Galileo API Error:', error?.response?.data || error.message);
    res.status(500).json({ 
      error: 'Failed to fetch flights from Travelport',
      details: error?.response?.data || 'Unknown error'
    });
  }
};