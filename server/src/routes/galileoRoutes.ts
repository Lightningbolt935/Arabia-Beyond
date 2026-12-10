import { Router } from 'express';
import { searchGalileoFlights } from '../controllers/galileoController';

// 1. TRACER BULLET: If the server reads this file, this MUST print in your terminal
console.log("GALILEO ROUTES FILE LOADED"); 

const router = Router();

// 2. SANITY CHECK ROUTE: A simple GET request to test the mounting
router.get('/ping', (req, res) => {
  res.json({ message: "Galileo Router is successfully mounted!" });
});

// 3. YOUR ACTUAL ROUTE
router.post('/test-connection', searchGalileoFlights);

export default router;