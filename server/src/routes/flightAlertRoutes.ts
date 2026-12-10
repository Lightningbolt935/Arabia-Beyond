import { Router } from 'express';
import {
    handleSubscribe,
    handleUnsubscribe,
    handleGetSubscriptions,
    handleGetFlightStatus,
    handleProcessAlerts,
} from '../controllers/flightAlertController';

const router = Router();

// POST   /api/alerts/subscribe          — Subscribe to flight alerts
router.post('/subscribe', handleSubscribe);

// DELETE /api/alerts/unsubscribe        — Unsubscribe from alerts
router.delete('/unsubscribe', handleUnsubscribe);

// GET    /api/alerts/subscriptions/:email — Get active subscriptions
router.get('/subscriptions/:email', handleGetSubscriptions);

// GET    /api/alerts/status/:flightNumber — Check flight status
router.get('/status/:flightNumber', handleGetFlightStatus);

// POST   /api/alerts/process            — Trigger alert processing (cron)
router.post('/process', handleProcessAlerts);

export default router;
