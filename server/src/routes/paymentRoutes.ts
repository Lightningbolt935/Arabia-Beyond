import { Router } from 'express';
import {
    getPaymentConfig,
    handleCreatePaypalOrder,
    handleCapturePaypalOrder,
    handleCreateKlarnaSession,
    handleCreateKlarnaOrder,
    handleGetBookingStatus,
} from '../controllers/paymentController';

const router = Router();

// Which gateways are active?
router.get('/config', getPaymentConfig);

// Get booking status (public)
router.get('/booking/:orderId', handleGetBookingStatus);

// PayPal
router.post('/paypal/create-order', handleCreatePaypalOrder);
router.post('/paypal/capture-order', handleCapturePaypalOrder);

// Klarna
router.post('/klarna/create-session', handleCreateKlarnaSession);
router.post('/klarna/create-order', handleCreateKlarnaOrder);

export default router;
