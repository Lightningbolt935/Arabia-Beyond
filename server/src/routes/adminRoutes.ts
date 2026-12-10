import { Router } from 'express';
import {
    handleAdminLogin, handleAdminVerify, handleAdminLogout, requireAdmin,
    handleGetAnalytics,
    handleGetTopPicks, handleCreateTopPick, handleUpdateTopPick,
    handleDeleteTopPick, handleReorderTopPicks,
    handleGetFlags, handleToggleFlag, handleCreateFlag, handleDeleteFlag,
    handleGetAuditLogs, handleCreateAuditLog,
} from '../controllers/adminController';
import {
    handleGetCommissionConfig,
    handleUpdateCommissionConfig,
    handlePreviewCommission,
} from '../controllers/commissionController';
import {
    handleGetLatencySummary,
    handleGetLatencyHistory,
} from '../controllers/latencyController';
import {
    handleGetSurgeRules,
    handleCreateSurgeRule,
    handleUpdateSurgeRule,
    handleDeleteSurgeRule,
    handleGetSurgeMultiplier,
} from '../controllers/surgePricingController';
import {
    handleGetSnapshots,
    handleGetSnapshotById,
    handleSaveSnapshot,
} from '../controllers/configHistoryController';
import {
    handleStreamLogs,
    handleGetRecentLogs,
} from '../controllers/logStreamController';
import {
    handleGetSoapLogs,
    handleGetSoapLogById,
} from '../controllers/soapLogController';
import {
    handleEditPassengerName,
    handleCancelBooking,
    handleProcessRefund,
    handleGetRefundRequests,
    handleUpdateRefundStatus,
} from '../controllers/refundController';

const router = Router();

// ─── Auth (public) ───────────────────────────────────────────
router.post('/auth/login', handleAdminLogin);
router.get('/auth/verify', handleAdminVerify);
router.post('/auth/logout', handleAdminLogout);

// ─── All routes below require admin token ────────────────────
router.use(requireAdmin);

// ─── Analytics ───────────────────────────────────────────────
router.get('/analytics', handleGetAnalytics);

// ─── Top Picks ───────────────────────────────────────────────
router.get('/top-picks', handleGetTopPicks);
router.post('/top-picks', handleCreateTopPick);
router.put('/top-picks/:id', handleUpdateTopPick);
router.delete('/top-picks/:id', handleDeleteTopPick);
router.post('/top-picks/reorder', handleReorderTopPicks);

// ─── Feature Flags ───────────────────────────────────────────
router.get('/flags', handleGetFlags);
router.post('/flags', handleCreateFlag);
router.patch('/flags/:key/toggle', handleToggleFlag);
router.delete('/flags/:key', handleDeleteFlag);

// ─── Audit Logs ──────────────────────────────────────────────
router.get('/logs', handleGetAuditLogs);
router.post('/logs', handleCreateAuditLog);

// ─── Commission Engine ──────────────────────────────────────
router.get('/commission', handleGetCommissionConfig);
router.put('/commission', handleUpdateCommissionConfig);
router.post('/commission/preview', handlePreviewCommission);
router.get('/commission/snapshots', handleGetSnapshots);
router.get('/commission/snapshots/:id', handleGetSnapshotById);
router.post('/commission/snapshots', handleSaveSnapshot);

// ─── GDS Latency Monitor ────────────────────────────────────
router.get('/latency', handleGetLatencySummary);
router.get('/latency/history', handleGetLatencyHistory);

// ─── Surge Pricing ──────────────────────────────────────────
router.get('/surge', handleGetSurgeRules);
router.post('/surge', handleCreateSurgeRule);
router.put('/surge/:id', handleUpdateSurgeRule);
router.delete('/surge/:id', handleDeleteSurgeRule);
router.get('/surge/multiplier', handleGetSurgeMultiplier);

// ─── Live Log Stream (SSE) ──────────────────────────────────
router.get('/logs/stream', handleStreamLogs);
router.get('/logs/recent', handleGetRecentLogs);

// ─── SOAP XML Logs ──────────────────────────────────────────
router.get('/soap-logs', handleGetSoapLogs);
router.get('/soap-logs/:id', handleGetSoapLogById);

// ─── Customer & Refund Desk ─────────────────────────────────
router.post('/refund/edit-passenger', handleEditPassengerName);
router.post('/refund/cancel', handleCancelBooking);
router.post('/refund/process', handleProcessRefund);
router.get('/refund/requests', handleGetRefundRequests);
router.patch('/refund/requests/:id/status', handleUpdateRefundStatus);

export default router;
