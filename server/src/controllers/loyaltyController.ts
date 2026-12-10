import { Request, Response } from 'express';
import { isOdooConfigured } from '../services/odooService';
import {
    calculatePoints,
    earnPoints,
    getBalance,
    getHistory,
    redeemPoints,
    getTierForPoints,
    TIERS,
} from '../services/loyaltyService';

// ─── Middleware guard ────────────────────────────────────────

function requireOdoo(res: Response): boolean {
    if (!isOdooConfigured()) {
        res.status(503).json({
            error: 'Odoo is not configured',
            hint: 'Add ODOO_URL, ODOO_DB, ODOO_USER, and ODOO_API_KEY to your .env file',
        });
        return false;
    }
    return true;
}

// ─── GET /api/loyalty/tiers ──────────────────────────────────

export async function handleGetTiers(_req: Request, res: Response) {
    res.json({ tiers: TIERS });
}

// ─── GET /api/loyalty/balance/:email ─────────────────────────

export async function handleGetBalance(req: Request, res: Response) {
    try {
        const email = req.params.email as string;
        if (!email) return res.status(400).json({ error: 'email parameter is required' });

        if (!isOdooConfigured()) {
            console.log('Odoo not configured. Returning mock balance for:', email);
            return res.json({
                totalPoints: 12500,
                currentTier: TIERS[2], // Gold
                nextTier: TIERS[3], // Platinum
                pointsToNextTier: 2500,
                lifetimeEarned: 24500,
                lifetimeRedeemed: 12000,
            });
        }

        const balance = await getBalance(email);
        res.json(balance);
    } catch (err: any) {
        console.error('Loyalty balance error:', err.message);
        res.status(500).json({ error: 'Failed to get balance', details: err.message });
    }
}

// ─── GET /api/loyalty/history/:email ─────────────────────────

export async function handleGetHistory(req: Request, res: Response) {
    try {
        const email = req.params.email as string;
        if (!email) return res.status(400).json({ error: 'email parameter is required' });

        if (!isOdooConfigured()) {
            console.log('Odoo not configured. Returning mock history for:', email);
            return res.json({
                transactions: [
                    {
                        id: 1,
                        date: new Date().toISOString(),
                        type: 'earn',
                        points: 1500,
                        description: 'Flight LHR → DXB (Business)',
                        flightNumber: 'BA 105',
                    },
                    {
                        id: 2,
                        date: new Date(Date.now() - 86400000 * 5).toISOString(),
                        type: 'redeem',
                        points: -5000,
                        description: 'Redeemed: Global Excursions',
                    },
                    {
                        id: 3,
                        date: new Date(Date.now() - 86400000 * 12).toISOString(),
                        type: 'earn',
                        points: 300,
                        description: 'Flight CDG → LHR (Economy)',
                        flightNumber: 'AF 123',
                    }
                ]
            });
        }

        const history = await getHistory(email);
        res.json({ transactions: history });
    } catch (err: any) {
        console.error('Loyalty history error:', err.message);
        res.status(500).json({ error: 'Failed to get history', details: err.message });
    }
}

// ─── POST /api/loyalty/earn ──────────────────────────────────

export async function handleEarnPoints(req: Request, res: Response) {
    if (!requireOdoo(res)) return;

    try {
        const {
            email, passengerName, totalAmount, currency, cabinClass,
            isRoundTrip, isInternational, origin, destination,
            flightNumber, bookingReference,
        } = req.body;

        if (!email || !totalAmount || !cabinClass || !origin || !destination) {
            return res.status(400).json({
                error: 'email, totalAmount, cabinClass, origin, and destination are required',
            });
        }

        const result = await earnPoints({
            email,
            passengerName,
            totalAmount: parseFloat(totalAmount),
            currency: currency || 'GBP',
            cabinClass,
            isRoundTrip: !!isRoundTrip,
            isInternational: !!isInternational,
            origin,
            destination,
            flightNumber,
            bookingReference,
        });

        res.json(result);
    } catch (err: any) {
        console.error('Loyalty earn error:', err.message);
        res.status(500).json({ error: 'Failed to earn points', details: err.message });
    }
}

// ─── POST /api/loyalty/redeem ────────────────────────────────

export async function handleRedeemPoints(req: Request, res: Response) {
    if (!requireOdoo(res)) return;

    try {
        const { email, points, description } = req.body;

        if (!email || !points || !description) {
            return res.status(400).json({ error: 'email, points, and description are required' });
        }

        const result = await redeemPoints(email, parseInt(points, 10), description);
        res.json(result);
    } catch (err: any) {
        console.error('Loyalty redeem error:', err.message);
        res.status(500).json({ error: 'Failed to redeem points', details: err.message });
    }
}

// ─── POST /api/loyalty/calculate ─────────────────────────────
// Preview calculator — does NOT require Odoo

export async function handleCalculatePoints(req: Request, res: Response) {
    try {
        const {
            totalAmount, cabinClass, isRoundTrip, isInternational,
            origin, destination, currentPoints,
        } = req.body;

        if (!totalAmount || !cabinClass || !origin || !destination) {
            return res.status(400).json({
                error: 'totalAmount, cabinClass, origin, and destination are required',
            });
        }

        const currentTier = currentPoints != null ? getTierForPoints(parseInt(currentPoints, 10)) : undefined;

        const result = calculatePoints(
            {
                email: '',
                totalAmount: parseFloat(totalAmount),
                cabinClass,
                isRoundTrip: !!isRoundTrip,
                isInternational: !!isInternational,
                origin,
                destination,
            },
            currentTier
        );

        res.json(result);
    } catch (err: any) {
        console.error('Loyalty calculate error:', err.message);
        res.status(500).json({ error: 'Failed to calculate points', details: err.message });
    }
}
