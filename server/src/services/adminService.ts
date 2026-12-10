// ──────────────────────────────────────────────────────────────
// Admin Service — JSON-file backed (swap to DB later)
// ──────────────────────────────────────────────────────────────
// All reads/writes go through this layer. When a database is
// ready, replace the fs read/write calls — controllers stay same.

import fs from 'fs';
import path from 'path';

const STORE_PATH = path.join(__dirname, '..', 'data', 'adminStore.json');

// ─── Types ───────────────────────────────────────────────────

export interface TopPick {
    id: string;
    destination: string;
    image: string;
    type: string;       // "Round Trip" | "One Way"
    dates: string;
    price: string;
    airline: string;
    priority: number;
    enabled: boolean;
    createdAt: string;
    updatedAt: string;
}

export interface FeatureFlag {
    key: string;
    description: string;
    enabled: boolean;
    updatedAt: string;
    updatedBy: string;
}

export interface AuditLog {
    id: string;
    timestamp: string;
    actor: string;
    action: string;
    target: string;
    details: string;
    level: 'info' | 'warn' | 'error';
}

export interface TopRoute {
    route: string;
    count: number;
}

export interface Analytics {
    totalBookings: number;
    totalRevenue: number;
    activeAlerts: number;
    loyaltyMembers: number;
    monthlyBookings: number[];
    topRoutes: TopRoute[];
    revenueByMonth: number[];
}

interface AdminStore {
    topPicks: TopPick[];
    featureFlags: Record<string, FeatureFlag>;
    auditLogs: AuditLog[];
    analytics: Analytics;
}

// ─── Store read/write ────────────────────────────────────────

function readStore(): AdminStore {
    const raw = fs.readFileSync(STORE_PATH, 'utf-8');
    return JSON.parse(raw);
}

function writeStore(store: AdminStore): void {
    fs.writeFileSync(STORE_PATH, JSON.stringify(store, null, 2), 'utf-8');
}

function genId(prefix: string): string {
    return `${prefix}_${Date.now().toString(36)}`;
}

// ─── Audit Log helper ────────────────────────────────────────

export function appendAuditLog(actor: string, action: string, target: string, details: string, level: 'info' | 'warn' | 'error' = 'info') {
    const store = readStore();
    store.auditLogs.unshift({
        id: genId('log'),
        timestamp: new Date().toISOString(),
        actor, action, target, details, level,
    });
    // Keep only the most recent 500 logs
    if (store.auditLogs.length > 500) store.auditLogs = store.auditLogs.slice(0, 500);
    writeStore(store);
}

// ═══════════════════════════════════════════════════════════
// TOP PICKS
// ═══════════════════════════════════════════════════════════

export function getTopPicks(): TopPick[] {
    return readStore().topPicks.sort((a, b) => a.priority - b.priority);
}

export function getEnabledTopPicks(): TopPick[] {
    return getTopPicks().filter(p => p.enabled);
}

export function createTopPick(data: Omit<TopPick, 'id' | 'createdAt' | 'updatedAt' | 'priority'>, actor: string): TopPick {
    const store = readStore();
    const pick: TopPick = {
        ...data,
        id: genId('tp'),
        priority: store.topPicks.length + 1,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
    };
    store.topPicks.push(pick);
    writeStore(store);
    appendAuditLog(actor, 'top_pick_create', pick.id, `Created top pick: ${pick.destination}`);
    return pick;
}

export function updateTopPick(id: string, data: Partial<TopPick>, actor: string): TopPick | null {
    const store = readStore();
    const idx = store.topPicks.findIndex(p => p.id === id);
    if (idx === -1) return null;
    const updated = { ...store.topPicks[idx], ...data, updatedAt: new Date().toISOString() };
    // Don't allow overwriting id or createdAt
    updated.id = store.topPicks[idx].id;
    updated.createdAt = store.topPicks[idx].createdAt;
    store.topPicks[idx] = updated;
    writeStore(store);
    appendAuditLog(actor, 'top_pick_update', id, `Updated top pick: ${updated.destination}`);
    return updated;
}

export function deleteTopPick(id: string, actor: string): boolean {
    const store = readStore();
    const pick = store.topPicks.find(p => p.id === id);
    if (!pick) return false;
    store.topPicks = store.topPicks.filter(p => p.id !== id);
    // Re-index priorities
    store.topPicks.forEach((p, i) => { p.priority = i + 1; });
    writeStore(store);
    appendAuditLog(actor, 'top_pick_delete', id, `Deleted top pick: ${pick.destination}`);
    return true;
}

export function reorderTopPicks(orderedIds: string[], actor: string): TopPick[] {
    const store = readStore();
    const reordered: TopPick[] = [];
    orderedIds.forEach((id, i) => {
        const pick = store.topPicks.find(p => p.id === id);
        if (pick) { pick.priority = i + 1; reordered.push(pick); }
    });
    // Append any picks not in the ordered list
    store.topPicks.forEach(p => {
        if (!orderedIds.includes(p.id)) { p.priority = reordered.length + 1; reordered.push(p); }
    });
    store.topPicks = reordered;
    writeStore(store);
    appendAuditLog(actor, 'top_picks_reorder', 'all', `Reordered ${orderedIds.length} top picks`);
    return reordered;
}

// ═══════════════════════════════════════════════════════════
// FEATURE FLAGS
// ═══════════════════════════════════════════════════════════

export function getFeatureFlags(): FeatureFlag[] {
    const flags = readStore().featureFlags;
    return Object.values(flags).sort((a, b) => a.key.localeCompare(b.key));
}

export function getFlag(key: string): FeatureFlag | undefined {
    return readStore().featureFlags[key];
}

export function isFlagEnabled(key: string): boolean {
    return readStore().featureFlags[key]?.enabled ?? false;
}

export function toggleFlag(key: string, actor: string): FeatureFlag | null {
    const store = readStore();
    const flag = store.featureFlags[key];
    if (!flag) return null;
    flag.enabled = !flag.enabled;
    flag.updatedAt = new Date().toISOString();
    flag.updatedBy = actor;
    writeStore(store);
    appendAuditLog(actor, 'flag_toggle', key, `${key} → ${flag.enabled ? 'enabled' : 'disabled'}`);
    return flag;
}

export function createFlag(data: { key: string; description: string; enabled: boolean }, actor: string): FeatureFlag {
    const store = readStore();
    const flag: FeatureFlag = {
        key: data.key,
        description: data.description,
        enabled: data.enabled,
        updatedAt: new Date().toISOString(),
        updatedBy: actor,
    };
    store.featureFlags[data.key] = flag;
    writeStore(store);
    appendAuditLog(actor, 'flag_create', data.key, `Created flag: ${data.key} (${data.enabled ? 'on' : 'off'})`);
    return flag;
}

export function deleteFlag(key: string, actor: string): boolean {
    const store = readStore();
    if (!store.featureFlags[key]) return false;
    delete store.featureFlags[key];
    writeStore(store);
    appendAuditLog(actor, 'flag_delete', key, `Deleted flag: ${key}`);
    return true;
}

// ═══════════════════════════════════════════════════════════
// AUDIT LOGS
// ═══════════════════════════════════════════════════════════

export function getAuditLogs(options?: {
    limit?: number;
    offset?: number;
    action?: string;
    actor?: string;
    search?: string;
}): { logs: AuditLog[]; total: number } {
    let logs = readStore().auditLogs;
    if (options?.action) logs = logs.filter(l => l.action === options.action);
    if (options?.actor) logs = logs.filter(l => l.actor === options.actor);
    if (options?.search) {
        const q = options.search.toLowerCase();
        logs = logs.filter(l =>
            l.details.toLowerCase().includes(q) ||
            l.target.toLowerCase().includes(q) ||
            l.action.toLowerCase().includes(q)
        );
    }
    const total = logs.length;
    const offset = options?.offset || 0;
    const limit = options?.limit || 50;
    return { logs: logs.slice(offset, offset + limit), total };
}

// ═══════════════════════════════════════════════════════════
// ANALYTICS
// ═══════════════════════════════════════════════════════════

import { dbGetBookingsAnalyticsData } from './bookingsDatabase';
import { dbGetStats } from './queueDatabase';

export function getAnalytics(): Analytics {
    const store = readStore();
    const baseAnalytics = store.analytics;

    try {
        const dbAnalytics = dbGetBookingsAnalyticsData();
        const queueStats = dbGetStats();
        
        // Active alerts can be defined as tickets that failed to issue
        const activeAlerts = queueStats.failed || 0;

        return {
            ...baseAnalytics,
            ...dbAnalytics,
            activeAlerts
        };
    } catch (err) {
        console.error('[AdminService] ❌ Failed to compute analytics from SQLite DB', err);
        return baseAnalytics;
    }
}

export function updateAnalytics(data: Partial<Analytics>): Analytics {
    const store = readStore();
    store.analytics = { ...store.analytics, ...data };
    writeStore(store);
    return store.analytics;
}
