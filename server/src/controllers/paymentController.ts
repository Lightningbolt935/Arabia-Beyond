import { Request, Response } from 'express';
import {
    isPaypalConfigured,
    isKlarnaConfigured,
    createPaypalOrder,
    capturePaypalOrder,
    createKlarnaSession,
    createKlarnaOrder,
    getBookingByOrderId,
} from '../services/paymentService';

// ─── GET /config ─────────────────────────────────────────────
// Returns which payment gateways are currently active
export async function getPaymentConfig(_req: Request, res: Response) {
    res.json({
        paypal: isPaypalConfigured(),
        klarna: isKlarnaConfigured(),
    });
}

// ─── GET /booking/:orderId ────────────────────────────────────
export async function handleGetBookingStatus(req: Request, res: Response) {
    try {
        const { orderId } = req.params;
        if (!orderId) {
            return res.status(400).json({ error: 'orderId is required' });
        }
        const booking = getBookingByOrderId(orderId as string);
        if (!booking) {
            return res.status(404).json({ error: 'Booking not found' });
        }
        res.json({ success: true, booking });
    } catch (err: any) {
        res.status(500).json({ error: err.message || 'Failed to retrieve booking status' });
    }
}

// ─── POST /paypal/create-order ───────────────────────────────
export async function handleCreatePaypalOrder(req: Request, res: Response) {
    if (!isPaypalConfigured()) {
        return res.status(503).json({ error: 'PayPal is not configured. Add PAYPAL_CLIENT_ID and PAYPAL_CLIENT_SECRET to .env' });
    }

    try {
        const { amount, currency, description, returnUrl, cancelUrl, bookingData } = req.body;

        if (!amount || !currency) {
            return res.status(400).json({ error: 'amount and currency are required' });
        }

        const result = await createPaypalOrder({
            amount,
            currency: currency || 'GBP',
            description: description || 'Arabia Beyond Booking',
            returnUrl: returnUrl || 'http://localhost:5173/payment-success',
            cancelUrl: cancelUrl || 'http://localhost:5173/payment-cancel',
            bookingData: bookingData, // Pass the passenger/flight data for persistence
        });

        res.json(result);
    } catch (err: any) {
        console.error('PayPal create-order error:', err.response?.data || err.message);
        res.status(500).json({
            error: 'Failed to create PayPal order',
            details: err.response?.data || err.message,
        });
    }
}

// ─── POST /paypal/capture-order ──────────────────────────────
export async function handleCapturePaypalOrder(req: Request, res: Response) {
    if (!isPaypalConfigured()) {
        return res.status(503).json({ error: 'PayPal is not configured.' });
    }

    try {
        const { orderId, payerId } = req.body;

        if (!orderId) {
            return res.status(400).json({ error: 'orderId is required' });
        }

        const result = await capturePaypalOrder(orderId, payerId);
        res.json(result);
    } catch (err: any) {
        const errorData = err.response?.data || err.message;
        console.error('PayPal capture error FULL OBJECT:', JSON.stringify(err.response?.data || {}, null, 2));
        console.error('PayPal capture error MESSAGE:', err.message);
        
        res.status(500).json({
            error: 'Failed to capture PayPal order',
            details: errorData,
            message: err.message
        });
    }
}

// ─── POST /klarna/create-session ─────────────────────────────
export async function handleCreateKlarnaSession(req: Request, res: Response) {
    if (!isKlarnaConfigured()) {
        return res.status(503).json({ error: 'Klarna is not configured. Add KLARNA_USERNAME and KLARNA_PASSWORD to .env' });
    }

    try {
        const { locale, purchaseCountry, purchaseCurrency, orderAmount, orderLines } = req.body;

        if (!orderAmount || !orderLines) {
            return res.status(400).json({ error: 'orderAmount and orderLines are required' });
        }

        const result = await createKlarnaSession({
            locale: locale || 'en-GB',
            purchaseCountry: purchaseCountry || 'GB',
            purchaseCurrency: purchaseCurrency || 'GBP',
            orderAmount,
            orderLines,
        });

        res.json(result);
    } catch (err: any) {
        console.error('Klarna create-session error:', err.response?.data || err.message);
        res.status(500).json({
            error: 'Failed to create Klarna session',
            details: err.response?.data || err.message,
        });
    }
}

// ─── POST /klarna/create-order ───────────────────────────────
export async function handleCreateKlarnaOrder(req: Request, res: Response) {
    if (!isKlarnaConfigured()) {
        return res.status(503).json({ error: 'Klarna is not configured.' });
    }

    try {
        const { authorizationToken, purchaseCountry, purchaseCurrency, locale, orderAmount, orderLines } = req.body;

        if (!authorizationToken || !orderAmount || !orderLines) {
            return res.status(400).json({ error: 'authorizationToken, orderAmount, and orderLines are required' });
        }

        const result = await createKlarnaOrder({
            authorizationToken,
            purchaseCountry: purchaseCountry || 'GB',
            purchaseCurrency: purchaseCurrency || 'GBP',
            locale: locale || 'en-GB',
            orderAmount,
            orderLines,
        });

        res.json(result);
    } catch (err: any) {
        console.error('Klarna create-order error:', err.response?.data || err.message);
        res.status(500).json({
            error: 'Failed to create Klarna order',
            details: err.response?.data || err.message,
        });
    }
}
