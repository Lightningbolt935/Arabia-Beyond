import { Router } from 'express';
import { flightsController, hotelsController, locationsController, inspirationController, dealsController, getTicketDetails } from '../controllers/amadeusController';
import { searchFlightsSoap, searchHotelsSoap, testCrypticCommand } from '../services/amadeusSoap.service';

const router = Router();

// GET /api/amadeus/flights
router.get('/flights', flightsController);

// GET /api/amadeus/hotels
router.get('/hotels', hotelsController);

// GET /api/amadeus/locations
router.get('/locations', locationsController);

// GET /api/amadeus/inspiration
router.get('/inspiration', inspirationController);

// GET /api/amadeus/deals
router.get('/deals', dealsController);

// GET /api/amadeus/ticket/:pnr
router.get('/ticket/:pnr', getTicketDetails);

// GET /api/amadeus/soap/flights — raw SOAP response
router.get('/soap/flights', async (req, res) => {
  try {
    const result = await searchFlightsSoap({
      origin: req.query.origin as string,
      destination: req.query.destination as string,
      departureDate: req.query.departureDate as string,
      returnDate: req.query.returnDate as string,
      adults: req.query.adults as string,
      cabin: req.query.cabin as string,
    });
    res.json(result);
  } catch (error: any) {
    console.error('SOAP flight search error:', error?.message || error);
    res.status(500).json({ error: 'Failed to fetch flights via SOAP', details: error?.message });
  }
});

// GET /api/amadeus/soap/hotels — raw SOAP hotel response
router.get('/soap/hotels', async (req, res) => {
  try {
    const result = await searchHotelsSoap({
      cityCode: req.query.cityCode as string,
      checkInDate: req.query.checkInDate as string,
      checkOutDate: req.query.checkOutDate as string,
      adults: req.query.adults as string,
    });
    res.json(result);
  } catch (error: any) {
    console.error('SOAP hotel search error:', error?.message || error);
    res.status(500).json({ error: 'Failed to fetch hotels via SOAP', details: error?.message });
  }
});

// GET /api/amadeus/soap/cryptic
router.get('/soap/cryptic', async (req, res) => {
  try {
    const result = await testCrypticCommand();
    res.json(result);
  } catch (error: any) {
    console.error('SOAP cryptic command error:', error?.message || error);
    res.status(500).json({ error: 'Failed to execute cryptic command', details: error?.message });
  }
});

export default router;
