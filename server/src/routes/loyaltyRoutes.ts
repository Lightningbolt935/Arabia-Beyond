import { Router } from 'express';
import {
    handleGetTiers,
    handleGetBalance,
    handleGetHistory,
    handleEarnPoints,
    handleRedeemPoints,
    handleCalculatePoints,
} from '../controllers/loyaltyController';

const router = Router();

// GET    /api/loyalty/tiers              — Get all tier definitions
router.get('/tiers', handleGetTiers);

// GET    /api/loyalty/balance/:email     — Get points balance & tier
router.get('/balance/:email', handleGetBalance);

// GET    /api/loyalty/history/:email     — Get transaction history
router.get('/history/:email', handleGetHistory);

// POST   /api/loyalty/earn              — Award points for a booking
router.post('/earn', handleEarnPoints);

// POST   /api/loyalty/redeem            — Redeem points
router.post('/redeem', handleRedeemPoints);

// POST   /api/loyalty/calculate         — Preview points (no Odoo needed)
router.post('/calculate', handleCalculatePoints);

export default router;
