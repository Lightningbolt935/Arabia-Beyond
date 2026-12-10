import path from 'path';
import fs from 'fs';

const { DatabaseSync } = require('node:sqlite') as any;

const DB_DIR = path.join(__dirname, '..', 'data');
const DB_PATH = path.join(DB_DIR, 'ticketQueue.db');

let db: any = null;

function getDb(): any {
    if (!db) {
        if (!fs.existsSync(DB_DIR)) {
            fs.mkdirSync(DB_DIR, { recursive: true });
        }
        db = new DatabaseSync(DB_PATH);
        db.exec('PRAGMA journal_mode = WAL');
        db.exec('PRAGMA synchronous = NORMAL');
        migrate();
    }
    return db;
}

function migrate(): void {
    const database = db!;
    database.exec(`
        CREATE TABLE IF NOT EXISTS ticket_queue (
            queueId TEXT PRIMARY KEY,
            orderId TEXT NOT NULL,
            bookingData TEXT NOT NULL,
            queuedAt TEXT NOT NULL,
            scheduledIssuanceAt TEXT NOT NULL,
            departureAt TEXT,
            status TEXT NOT NULL DEFAULT 'pending',
            pnr TEXT,
            issuedAt TEXT,
            failureReason TEXT,
            overriddenBy TEXT,
            notifiedQueued INTEGER NOT NULL DEFAULT 0,
            notifiedIssued INTEGER NOT NULL DEFAULT 0,
            createdAt TEXT NOT NULL DEFAULT (datetime('now'))
        )
    `);
    database.exec(`
        CREATE INDEX IF NOT EXISTS idx_ticket_queue_status ON ticket_queue(status)
    `);
    database.exec(`
        CREATE INDEX IF NOT EXISTS idx_ticket_queue_orderId ON ticket_queue(orderId)
    `);
    database.exec(`
        CREATE INDEX IF NOT EXISTS idx_ticket_queue_scheduled ON ticket_queue(scheduledIssuanceAt)
    `);
}

export interface QueueEntryRow {
    queueId: string;
    orderId: string;
    bookingData: string;
    queuedAt: string;
    scheduledIssuanceAt: string;
    departureAt: string | null;
    status: string;
    pnr: string | null;
    issuedAt: string | null;
    failureReason: string | null;
    overriddenBy: string | null;
    notifiedQueued: number;
    notifiedIssued: number;
}

export function dbReadAllEntries(): QueueEntryRow[] {
    const database = getDb();
    const stmt = database.prepare('SELECT * FROM ticket_queue ORDER BY queuedAt DESC');
    return stmt.all() as QueueEntryRow[];
}

export function dbReadEntriesByStatus(status: string): QueueEntryRow[] {
    const database = getDb();
    const stmt = database.prepare('SELECT * FROM ticket_queue WHERE status = ? ORDER BY queuedAt DESC');
    return stmt.all(status) as QueueEntryRow[];
}

export function dbReadEntry(queueId: string): QueueEntryRow | undefined {
    const database = getDb();
    const stmt = database.prepare('SELECT * FROM ticket_queue WHERE queueId = ?');
    return stmt.get(queueId) as QueueEntryRow | undefined;
}

export function dbInsertEntry(entry: {
    queueId: string;
    orderId: string;
    bookingData: any;
    queuedAt: string;
    scheduledIssuanceAt: string;
    departureAt: string | null;
    status: string;
    pnr: string | null;
    issuedAt: string | null;
    failureReason: string | null;
    overriddenBy: string | null;
    notifiedQueued: boolean;
    notifiedIssued: boolean;
}): void {
    const database = getDb();
    const stmt = database.prepare(`
        INSERT INTO ticket_queue (
            queueId, orderId, bookingData, queuedAt, scheduledIssuanceAt,
            departureAt, status, pnr, issuedAt, failureReason,
            overriddenBy, notifiedQueued, notifiedIssued
        ) VALUES (
            :queueId, :orderId, :bookingData, :queuedAt, :scheduledIssuanceAt,
            :departureAt, :status, :pnr, :issuedAt, :failureReason,
            :overriddenBy, :notifiedQueued, :notifiedIssued
        )
    `);
    stmt.setAllowBareNamedParameters(true);
    stmt.run({
        queueId: entry.queueId,
        orderId: entry.orderId,
        bookingData: JSON.stringify(entry.bookingData),
        queuedAt: entry.queuedAt,
        scheduledIssuanceAt: entry.scheduledIssuanceAt,
        departureAt: entry.departureAt,
        status: entry.status,
        pnr: entry.pnr,
        issuedAt: entry.issuedAt,
        failureReason: entry.failureReason,
        overriddenBy: entry.overriddenBy,
        notifiedQueued: entry.notifiedQueued ? 1 : 0,
        notifiedIssued: entry.notifiedIssued ? 1 : 0,
    });
}

export function dbUpdateEntry(queueId: string, updates: Partial<{
    status: string;
    pnr: string | null;
    issuedAt: string | null;
    failureReason: string | null;
    overriddenBy: string | null;
    notifiedQueued: boolean;
    notifiedIssued: boolean;
}>): void {
    const database = getDb();
    const fields: string[] = [];
    const params: Record<string, any> = { queueId };

    if (updates.status !== undefined) { fields.push('status = :status'); params.status = updates.status; }
    if (updates.pnr !== undefined) { fields.push('pnr = :pnr'); params.pnr = updates.pnr; }
    if (updates.issuedAt !== undefined) { fields.push('issuedAt = :issuedAt'); params.issuedAt = updates.issuedAt; }
    if (updates.failureReason !== undefined) { fields.push('failureReason = :failureReason'); params.failureReason = updates.failureReason; }
    if (updates.overriddenBy !== undefined) { fields.push('overriddenBy = :overriddenBy'); params.overriddenBy = updates.overriddenBy; }
    if (updates.notifiedQueued !== undefined) { fields.push('notifiedQueued = :notifiedQueued'); params.notifiedQueued = updates.notifiedQueued ? 1 : 0; }
    if (updates.notifiedIssued !== undefined) { fields.push('notifiedIssued = :notifiedIssued'); params.notifiedIssued = updates.notifiedIssued ? 1 : 0; }

    if (fields.length === 0) return;

    const stmt = database.prepare(`UPDATE ticket_queue SET ${fields.join(', ')} WHERE queueId = :queueId`);
    stmt.setAllowBareNamedParameters(true);
    stmt.run(params);
}

export function dbDeleteEntry(queueId: string): void {
    const database = getDb();
    const stmt = database.prepare('DELETE FROM ticket_queue WHERE queueId = ?');
    stmt.run(queueId);
}

export function dbGetStats(): {
    pending: number;
    processing: number;
    issuedToday: number;
    failed: number;
    overridden: number;
    total: number;
} {
    const database = getDb();
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);
    const todayStr = todayStart.toISOString();

    const total = (database.prepare('SELECT COUNT(*) as count FROM ticket_queue').get() as any).count;
    const pending = (database.prepare("SELECT COUNT(*) as count FROM ticket_queue WHERE status = 'pending'").get() as any).count;
    const processing = (database.prepare("SELECT COUNT(*) as count FROM ticket_queue WHERE status = 'processing'").get() as any).count;
    const failed = (database.prepare("SELECT COUNT(*) as count FROM ticket_queue WHERE status = 'failed'").get() as any).count;
    const overridden = (database.prepare("SELECT COUNT(*) as count FROM ticket_queue WHERE status = 'overridden'").get() as any).count;
    const issuedToday = (database.prepare(
        "SELECT COUNT(*) as count FROM ticket_queue WHERE (status = 'issued' OR status = 'overridden') AND issuedAt >= ?"
    ).get(todayStr) as any).count;

    return { pending, processing, issuedToday, failed, overridden, total };
}

export function dbClose(): void {
    if (db) {
        db.close();
        db = null;
    }
}
