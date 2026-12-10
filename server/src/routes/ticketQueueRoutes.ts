// ──────────────────────────────────────────────────────────────
// Ticket Queue Routes — Admin API
// ──────────────────────────────────────────────────────────────
// All routes require admin authentication via requireAdmin middleware.
// Mounted at /api/queue in server.ts

import { Router, Request, Response } from 'express';
import { requireAdmin } from '../controllers/adminController';
import { getQueuedBookings, getQueueStats, forceIssueNow } from '../services/ticketQueueService';

const router = Router();

// All queue routes require admin auth
router.use(requireAdmin);

// ─── GET /api/queue/list ──────────────────────────────────────
// Returns all queue entries, sorted newest first.
// Supports ?status= filter (pending|issued|failed|overridden|processing)
router.get('/list', async (req: Request, res: Response) => {
    try {
        const statusFilter = req.query.status as string | undefined;
        let entries = getQueuedBookings();

        if (statusFilter) {
            entries = entries.filter(e => e.status === statusFilter);
        }

        // Sort newest first
        entries = entries.sort(
            (a, b) => new Date(b.queuedAt).getTime() - new Date(a.queuedAt).getTime()
        );

        // Enrich with computed fields for the UI
        const enriched = entries.map(e => ({
            ...e,
            minutesUntilIssuance: Math.max(
                0,
                Math.round((new Date(e.scheduledIssuanceAt).getTime() - Date.now()) / 60000)
            ),
            isOverdue: e.status === 'pending' && new Date(e.scheduledIssuanceAt).getTime() < Date.now(),
            // Safe passenger info for display (no sensitive data)
            passengerName: (() => {
                const p = Array.isArray(e.bookingData?.passenger)
                    ? e.bookingData.passenger[0]
                    : e.bookingData?.passenger;
                return p ? `${p.firstName || ''} ${p.lastName || ''}`.trim() : 'Unknown';
            })(),
            flightSummary: (() => {
                const f = e.bookingData?.flight;
                return f ? `${f.origin || '?'} → ${f.destination || '?'} (${f.flightNumbers || 'N/A'})` : 'N/A';
            })(),
            departureDate: e.bookingData?.flight?.departureDate || 'N/A',
        }));

        res.json({ entries: enriched, total: enriched.length });
    } catch (err: any) {
        console.error('[QueueRoute] /list error:', err);
        res.status(500).json({ error: err.message });
    }
});

// ─── GET /api/queue/stats ─────────────────────────────────────
// Summary stats for the admin dashboard widget.
router.get('/stats', (_req: Request, res: Response) => {
    try {
        res.json(getQueueStats());
    } catch (err: any) {
        res.status(500).json({ error: err.message });
    }
});

// ─── POST /api/queue/:queueId/force-issue ─────────────────────
// Admin manually triggers immediate ticket issuance for a queued entry.
router.post('/:queueId/force-issue', async (req: Request, res: Response) => {
    try {
        const queueId = String(req.params.queueId);
        const adminUser = (req as any).adminUser || 'admin';

        console.log(`[QueueRoute] Admin "${adminUser}" force-issuing queue entry: ${queueId}`);

        const result = await forceIssueNow(queueId, adminUser);

        if (!result) {
            return res.status(404).json({
                error: 'Queue entry not found or not in pending state',
                queueId,
            });
        }

        res.json({
            success: true,
            queueId: result.queueId,
            pnr: result.pnr,
            status: result.status,
            issuedAt: result.issuedAt,
            overriddenBy: result.overriddenBy,
        });
    } catch (err: any) {
        console.error('[QueueRoute] force-issue error:', err);
        res.status(500).json({ error: err.message });
    }
});

export default router;
