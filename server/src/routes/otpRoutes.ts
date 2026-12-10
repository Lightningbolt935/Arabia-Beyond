import { Router } from 'express';
import {
    handleGetCountries,
    handleSendOtp,
    handleVerifyOtp,
    handleCheckStatus,
    handleValidatePhone,
    handleBookingConfirmation,
} from '../controllers/otpController';

const router = Router();

// GET    /api/otp/countries             — Get country dial codes + phone lengths
router.get('/countries', handleGetCountries);

// POST   /api/otp/send                  — Send OTP (email or SMS)
router.post('/send', handleSendOtp);

// POST   /api/otp/verify                — Verify OTP code
router.post('/verify', handleVerifyOtp);

// GET    /api/otp/status                — Check verification status
router.get('/status', handleCheckStatus);

// POST   /api/otp/validate-phone        — Validate phone number length
router.post('/validate-phone', handleValidatePhone);

// POST   /api/otp/booking-confirmation  — Send booking confirmation email+SMS
router.post('/booking-confirmation', handleBookingConfirmation);

export default router;
