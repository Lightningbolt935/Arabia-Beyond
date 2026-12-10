import { Request, Response } from 'express';
import { isOdooConfigured } from '../services/odooService';
import {
    subscribeToAlerts,
    unsubscribeFromAlerts,
    getSubscriptions,
    checkFlightStatus,
    processAllAlerts,
} from '../services/flightAlertService';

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

// ─── POST /api/alerts/subscribe ──────────────────────────────

export async function handleSubscribe(req: Request, res: Response) {
    if (!requireOdoo(res)) return;

    try {
        const { email, flightNumber, departureDate, passengerName } = req.body;

        if (!email || !flightNumber || !departureDate) {
            return res.status(400).json({ error: 'email, flightNumber, and departureDate are required' });
        }

        const result = await subscribeToAlerts({ email, flightNumber, departureDate, passengerName });
        res.json(result);
    } catch (err: any) {
        console.error('Alert subscribe error:', err.message);
        res.status(500).json({ error: 'Failed to subscribe to alerts', details: err.message });
    }
}

// ─── DELETE /api/alerts/unsubscribe ──────────────────────────

export async function handleUnsubscribe(req: Request, res: Response) {
    if (!requireOdoo(res)) return;

    try {
        const { email, flightNumber } = req.body;

        if (!email || !flightNumber) {
            return res.status(400).json({ error: 'email and flightNumber are required' });
        }

        const result = await unsubscribeFromAlerts(email, flightNumber);
        res.json(result);
    } catch (err: any) {
        console.error('Alert unsubscribe error:', err.message);
        res.status(500).json({ error: 'Failed to unsubscribe', details: err.message });
    }
}

// ─── GET /api/alerts/subscriptions/:email ────────────────────

export async function handleGetSubscriptions(req: Request, res: Response) {
    if (!requireOdoo(res)) return;

    try {
        const email = req.params.email as string;
        if (!email) return res.status(400).json({ error: 'email parameter is required' });

        const subs = await getSubscriptions(email);
        res.json({ subscriptions: subs });
    } catch (err: any) {
        console.error('Get subscriptions error:', err.message);
        res.status(500).json({ error: 'Failed to get subscriptions', details: err.message });
    }
}

// ─── GET /api/alerts/status/:flightNumber ────────────────────

export async function handleGetFlightStatus(req: Request, res: Response) {
    try {
        const flightNumber = req.params.flightNumber as string;
        if (!flightNumber) return res.status(400).json({ error: 'flightNumber parameter is required' });

        const status = await checkFlightStatus(flightNumber);
        res.json(status);
    } catch (err: any) {
        console.error('Flight status error:', err.message);
        res.status(500).json({ error: 'Failed to check flight status', details: err.message });
    }
}

// ─── POST /api/alerts/process ────────────────────────────────

export async function handleProcessAlerts(req: Request, res: Response) {
    if (!requireOdoo(res)) return;

    try {
        const result = await processAllAlerts();
        res.json(result);
    } catch (err: any) {
        console.error('Process alerts error:', err.message);
        res.status(500).json({ error: 'Failed to process alerts', details: err.message });
    }
}
