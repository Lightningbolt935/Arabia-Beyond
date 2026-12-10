import express from 'express';
import { getHotels } from '../controllers/hotelController';

const router = express.Router();

// Fetch hotels from Amadeus
router.get('/search', getHotels);

export default router;
