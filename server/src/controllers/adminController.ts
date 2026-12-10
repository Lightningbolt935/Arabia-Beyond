import { Request, Response, NextFunction } from 'express';
import crypto from 'crypto';
import {
    getTopPicks, getEnabledTopPicks, createTopPick, updateTopPick,
    deleteTopPick, reorderTopPicks,
    getFeatureFlags, toggleFlag, createFlag, deleteFlag,
    getAuditLogs, appendAuditLog,
    getAnalytics,
} from '../services/adminService';

// ═══ AUTH ═════════════════════════════════════════════════════

// In-memory token store (swap to DB/Redis later)
const activeSessions: Map<string, { username: string; expiresAt: number }> = new Map();
const SESSION_DURATION = 8 * 60 * 60 * 1000; // 8 hours

export async function handleAdminLogin(req: Request, res: Response) {
    try {
        const { username, password } = req.body;
        const adminUser = process.env.ADMIN_USERNAME || 'admin';
        const adminPass = process.env.ADMIN_PASSWORD || 'arabia2026';

        if (username !== adminUser || password !== adminPass) {
            appendAuditLog(username || 'unknown', 'login_failed', 'admin_auth', `Failed login attempt for "${username}"`);
            return res.status(401).json({ success: false, message: 'Invalid credentials' });
        }

        const token = crypto.randomBytes(32).toString('hex');
        activeSessions.set(token, { username, expiresAt: Date.now() + SESSION_DURATION });
        appendAuditLog(username, 'login_success', 'admin_auth', `Admin logged in`);
        res.json({ success: true, token, username });
    } catch (err: any) {
        res.status(500).json({ error: err.message });
    }
}

export async function handleAdminVerify(req: Request, res: Response) {
    const token = (req.headers.authorization || '').replace('Bearer ', '');
    const session = activeSessions.get(token);
    if (!session || session.expiresAt < Date.now()) {
        activeSessions.delete(token);
        return res.json({ valid: false });
    }
    res.json({ valid: true, username: session.username });
}

export async function handleAdminLogout(req: Request, res: Response) {
    const token = (req.headers.authorization || '').replace('Bearer ', '');
    const session = activeSessions.get(token);
    if (session) {
        appendAuditLog(session.username, 'logout', 'admin_auth', 'Admin logged out');
        activeSessions.delete(token);
    }
    res.json({ success: true });
}

// Middleware to protect admin routes
export function requireAdmin(req: Request, res: Response, next: NextFunction) {
    const token = (req.headers.authorization || '').replace('Bearer ', '');
    const session = activeSessions.get(token);
    if (!session || session.expiresAt < Date.now()) {
        activeSessions.delete(token);
        return res.status(401).json({ error: 'Unauthorized' });
    }
    // Attach username to request for audit logs
    (req as any).adminUser = session.username;
    next();
}

const getActor = (req: Request) => (req as any).adminUser || 'admin';

// ═══ ANALYTICS ═══════════════════════════════════════════════

export async function handleGetAnalytics(_req: Request, res: Response) {
    try {
        res.json(getAnalytics());
    } catch (err: any) {
        res.status(500).json({ error: err.message });
    }
}

// ═══ TOP PICKS ═══════════════════════════════════════════════

export async function handleGetTopPicks(req: Request, res: Response) {
    try {
        const enabledOnly = req.query.enabled === 'true';
        res.json(enabledOnly ? getEnabledTopPicks() : getTopPicks());
    } catch (err: any) {
        res.status(500).json({ error: err.message });
    }
}

export async function handleCreateTopPick(req: Request, res: Response) {
    try {
        const { destination, image, type, dates, price, airline, enabled } = req.body;
        if (!destination || !price) {
            return res.status(400).json({ error: 'destination and price are required' });
        }
        const pick = createTopPick({
            destination, image: image || '', type: type || 'Round Trip',
            dates: dates || '', price, airline: airline || '', enabled: enabled !== false,
        }, getActor(req));
        res.status(201).json(pick);
    } catch (err: any) {
        res.status(500).json({ error: err.message });
    }
}

export async function handleUpdateTopPick(req: Request, res: Response) {
    try {
        const id = req.params.id as string;
        const updated = updateTopPick(id, req.body, getActor(req));
        if (!updated) return res.status(404).json({ error: 'Top pick not found' });
        res.json(updated);
    } catch (err: any) {
        res.status(500).json({ error: err.message });
    }
}

export async function handleDeleteTopPick(req: Request, res: Response) {
    try {
        const id = req.params.id as string;
        const ok = deleteTopPick(id, getActor(req));
        if (!ok) return res.status(404).json({ error: 'Top pick not found' });
        res.json({ success: true });
    } catch (err: any) {
        res.status(500).json({ error: err.message });
    }
}

export async function handleReorderTopPicks(req: Request, res: Response) {
    try {
        const { orderedIds } = req.body;
        if (!Array.isArray(orderedIds)) return res.status(400).json({ error: 'orderedIds array required' });
        const reordered = reorderTopPicks(orderedIds, getActor(req));
        res.json(reordered);
    } catch (err: any) {
        res.status(500).json({ error: err.message });
    }
}

// ═══ FEATURE FLAGS ═══════════════════════════════════════════

export async function handleGetFlags(_req: Request, res: Response) {
    try {
        res.json(getFeatureFlags());
    } catch (err: any) {
        res.status(500).json({ error: err.message });
    }
}

export async function handleToggleFlag(req: Request, res: Response) {
    try {
        const key = req.params.key as string;
        const flag = toggleFlag(key, getActor(req));
        if (!flag) return res.status(404).json({ error: 'Flag not found' });
        res.json(flag);
    } catch (err: any) {
        res.status(500).json({ error: err.message });
    }
}

export async function handleCreateFlag(req: Request, res: Response) {
    try {
        const { key, description, enabled } = req.body;
        if (!key) return res.status(400).json({ error: 'key is required' });
        const flag = createFlag({ key, description: description || '', enabled: !!enabled }, getActor(req));
        res.status(201).json(flag);
    } catch (err: any) {
        res.status(500).json({ error: err.message });
    }
}

export async function handleDeleteFlag(req: Request, res: Response) {
    try {
        const key = req.params.key as string;
        const ok = deleteFlag(key, getActor(req));
        if (!ok) return res.status(404).json({ error: 'Flag not found' });
        res.json({ success: true });
    } catch (err: any) {
        res.status(500).json({ error: err.message });
    }
}

// ═══ AUDIT LOGS ══════════════════════════════════════════════

export async function handleGetAuditLogs(req: Request, res: Response) {
    try {
        const limit = parseInt(req.query.limit as string) || 50;
        const offset = parseInt(req.query.offset as string) || 0;
        const action = req.query.action as string | undefined;
        const actor = req.query.actor as string | undefined;
        const search = req.query.search as string | undefined;
        res.json(getAuditLogs({ limit, offset, action, actor, search }));
    } catch (err: any) {
        res.status(500).json({ error: err.message });
    }
}

export async function handleCreateAuditLog(req: Request, res: Response) {
    try {
        const { action, target, details, level } = req.body;
        if (!action) return res.status(400).json({ error: 'action is required' });
        appendAuditLog(getActor(req), action, target || '', details || '', level || 'info');
        res.status(201).json({ success: true });
    } catch (err: any) {
        res.status(500).json({ error: err.message });
    }
}
