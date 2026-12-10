import { Request, Response } from 'express';
import {
    sendOtp,
    verifyOtp,
    isVerified,
    validatePhone,
    sendBookingConfirmation,
    COUNTRY_PHONE_DATA,
} from '../services/otpService';
import userService from '../services/userService';

// ─── GET /api/otp/countries ──────────────────────────────────

export async function handleGetCountries(_req: Request, res: Response) {
    res.json({ countries: COUNTRY_PHONE_DATA });
}

// ─── POST /api/otp/send ─────────────────────────────────────

export async function handleSendOtp(req: Request, res: Response) {
    try {
        const { target, channel } = req.body;

        if (!target || !channel) {
            return res.status(400).json({ error: 'target and channel (email/sms) are required' });
        }

        if (channel !== 'email' && channel !== 'sms') {
            return res.status(400).json({ error: 'channel must be either "email" or "sms"' });
        }

        // Basic email validation
        if (channel === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(target)) {
            return res.status(400).json({ error: 'Invalid email address' });
        }

        const result = await sendOtp(target, channel);
        res.json(result);
    } catch (err: any) {
        console.error('Send OTP error:', err.message);
        res.status(500).json({ error: 'Failed to send OTP', details: err.message });
    }
}

// ─── POST /api/otp/verify ────────────────────────────────────

export async function handleVerifyOtp(req: Request, res: Response) {
    try {
        const { target, channel, code } = req.body;

        if (!target || !channel || !code) {
            return res.status(400).json({ error: 'target, channel, and code are required' });
        }

        const result = verifyOtp(target, channel, code);

        if (result.success) {
            // Find or create the user in the database
            const { user, isNew } = userService.findOrCreateUser(channel, target);
            return res.json({
                ...result,
                user,
                isNew
            });
        }

        res.json(result);
    } catch (err: any) {
        console.error('Verify OTP error:', err.message);
        res.status(500).json({ error: 'Failed to verify OTP', details: err.message });
    }
}

// ─── GET /api/otp/status ─────────────────────────────────────

export async function handleCheckStatus(req: Request, res: Response) {
    try {
        const target = req.query.target as string;
        const channel = req.query.channel as string;

        if (!target || !channel) {
            return res.status(400).json({ error: 'target and channel query params are required' });
        }

        res.json({ verified: isVerified(target, channel as 'email' | 'sms') });
    } catch (err: any) {
        console.error('OTP status error:', err.message);
        res.status(500).json({ error: 'Failed to check status', details: err.message });
    }
}

// ─── POST /api/otp/validate-phone ────────────────────────────

export async function handleValidatePhone(req: Request, res: Response) {
    try {
        const { phone, countryCode } = req.body;

        if (!phone || !countryCode) {
            return res.status(400).json({ error: 'phone and countryCode are required' });
        }

        const result = validatePhone(phone, countryCode);
        res.json(result);
    } catch (err: any) {
        console.error('Validate phone error:', err.message);
        res.status(500).json({ error: 'Failed to validate phone', details: err.message });
    }
}

// ─── POST /api/otp/booking-confirmation ──────────────────────

export async function handleBookingConfirmation(req: Request, res: Response) {
    try {
        const {
            email, phone, passengerName, flightNumber,
            origin, destination, departureDate, departureTime,
            bookingReference,
        } = req.body;

        if (!email || !phone || !passengerName || !flightNumber || !origin || !destination) {
            return res.status(400).json({ error: 'Missing required booking fields' });
        }

        await sendBookingConfirmation({
            email,
            phone,
            passengerName,
            flightNumber,
            origin,
            destination,
            departureDate: departureDate || '',
            departureTime: departureTime || '',
            bookingReference: bookingReference || `CL${Date.now().toString(36).toUpperCase()}`,
        });

        res.json({ success: true, message: 'Booking confirmation sent' });
    } catch (err: any) {
        console.error('Booking confirmation error:', err.message);
        res.status(500).json({ error: 'Failed to send confirmation', details: err.message });
    }
}
