import { Router } from 'express';
import { searchAllFlights, getCalendarPrices } from '../controllers/searchController';

const router = Router();

// GET /api/search/flights
router.get('/flights', searchAllFlights);

// GET /api/search/calendar-prices
router.get('/calendar-prices', getCalendarPrices);

export default router;