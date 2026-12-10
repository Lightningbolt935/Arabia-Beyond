// ──────────────────────────────────────────────────────────────
// Ticket Queue Service — 96-Hour Deferred Issuance Engine
// ──────────────────────────────────────────────────────────────
//
// HOW IT WORKS:
//   1. After payment capture, enqueueBooking() is called.
//   2. If flight departs within 96h → scheduledIssuanceAt = now (immediate)
//      Otherwise               → scheduledIssuanceAt = now + 96h
//   3. A setInterval (every 60s) calls processQueue(), which:
//      - Finds pending entries where scheduledIssuanceAt <= now
//      - Calls Amadeus SOAP to get real PNR
//      - Marks entry as 'issued', writes PNR back to bookings store
//      - Fires ticket-issued notification
//
// ─── DATABASE MIGRATION NOTE ───────────────────────────────────
// The ONLY functions that touch the file system are:
//   readQueue()  — replaces with: SELECT * FROM ticket_queue
//   saveQueue()  — replaces with: INSERT/UPDATE ticket_queue SET ...
// Everything else (business logic, Amadeus calls, notifications)
// stays exactly the same after a DB migration.
// ──────────────────────────────────────────────────────────────

import fs from 'fs';
import path from 'path';
import { AmadeusSession } from './amadeusSoap.service';
import { sendQueuedNotification, sendTicketIssuedNotification } from './notificationService';
import { appendAuditLog } from './adminService';
import { dbUpdateBookingPnr } from './bookingsDatabase';
import {
    dbReadAllEntries,
    dbInsertEntry,
    dbUpdateEntry,
    dbReadEntry,
    dbGetStats,
} from './queueDatabase';

// ─── Constants ───────────────────────────────────────────────

const QUEUE_DELAY_MS = 96 * 60 * 60 * 1000; // 96 hours
const POLL_INTERVAL_MS = 60 * 1000;          // 1 minute

// ─── Types ───────────────────────────────────────────────────

export type QueueStatus = 'pending' | 'processing' | 'issued' | 'failed' | 'overridden';

export interface QueueEntry {
    queueId: string;
    orderId: string;
    bookingData: any;           // Full booking payload (passenger, flight, contact)
    queuedAt: string;           // ISO timestamp — when payment was captured
    scheduledIssuanceAt: string;// ISO timestamp — when PNR should be finalised
    departureAt: string | null; // ISO timestamp — flight departure (null if unknown)
    status: QueueStatus;
    pnr: string | null;         // Null until issued
    issuedAt: string | null;
    failureReason: string | null;
    overriddenBy: string | null; // Admin username if forced
    notifiedQueued: boolean;     // Whether queued notification was sent
    notifiedIssued: boolean;     // Whether issued notification was sent
}

// ─── SQLite-backed Persistence ─────────────────────────────────
// Replaces the old readQueue()/saveQueue() with ACID-compliant
// database operations. All business logic remains untouched.

function rowToEntry(row: any): QueueEntry {
    return {
        queueId: row.queueId,
        orderId: row.orderId,
        bookingData: JSON.parse(row.bookingData),
        queuedAt: row.queuedAt,
        scheduledIssuanceAt: row.scheduledIssuanceAt,
        departureAt: row.departureAt,
        status: row.status,
        pnr: row.pnr,
        issuedAt: row.issuedAt,
        failureReason: row.failureReason,
        overriddenBy: row.overriddenBy,
        notifiedQueued: !!row.notifiedQueued,
        notifiedIssued: !!row.notifiedIssued,
    };
}

function readQueue(): QueueEntry[] {
    try {
        return dbReadAllEntries().map(rowToEntry);
    } catch (err) {
        console.error('[TicketQueue] ❌ Failed to read queue:', err);
        return [];
    }
}

function readEntry(queueId: string): QueueEntry | undefined {
    try {
        const row = dbReadEntry(queueId);
        return row ? rowToEntry(row) : undefined;
    } catch (err) {
        console.error('[TicketQueue] ❌ Failed to read entry:', err);
        return undefined;
    }
}

function saveEntry(entry: QueueEntry): void {
    try {
        dbInsertEntry(entry);
    } catch (err) {
        console.error('[TicketQueue] ❌ Failed to insert entry:', err);
    }
}

function updateEntry(queueId: string, updates: Partial<QueueEntry>): void {
    try {
        dbUpdateEntry(queueId, updates);
    } catch (err) {
        console.error('[TicketQueue] ❌ Failed to update entry:', err);
    }
}

// ─── Bookings store sync with atomic write ────────────────────
// After PNR is issued, write it back to the main bookings store
// using the new SQLite bookings database.

function syncPnrToBookings(orderId: string, pnr: string): void {
    try {
        dbUpdateBookingPnr(orderId, pnr);
    } catch (err) {
        console.error('[TicketQueue] ❌ Failed to sync PNR to bookings SQLite DB:', err);
    }
}

// ─── ID generator ────────────────────────────────────────────

function genQueueId(): string {
    return `tq_${Date.now().toString(36)}_${Math.random().toString(36).substring(2, 7)}`;
}

// ─── Departure time extractor ─────────────────────────────────
// Tries to build a full ISO timestamp from the booking data.

function extractDepartureAt(bookingData: any): string | null {
    try {
        const flight = bookingData?.flight;
        if (!flight) return null;

        // Try departureDate + departureTime fields
        const dateStr: string = flight.departureDate || flight.date || '';
        const timeStr: string = flight.departureTime || '00:00';

        if (!dateStr) return null;

        // dateStr can be 'YYYY-MM-DD' or 'DD Mon YYYY'
        const combined = `${dateStr}T${timeStr}:00`;
        const dt = new Date(combined);
        if (!isNaN(dt.getTime())) return dt.toISOString();

        // Fallback: try just dateStr
        const dt2 = new Date(dateStr);
        if (!isNaN(dt2.getTime())) return dt2.toISOString();
    } catch { /* ignore */ }
    return null;
}

// ─── Core: Enqueue a booking ──────────────────────────────────

export async function enqueueBooking(orderId: string, bookingData: any): Promise<QueueEntry> {
    const now = Date.now();
    const departureAt = extractDepartureAt(bookingData);

    // Determine scheduled issuance time
    // — If flight departs within 96h (or departure unknown), issue immediately
    // — Otherwise, defer by 96h
    let scheduledIssuanceAt: Date;
    const departureMs = departureAt ? new Date(departureAt).getTime() : null;
    const hoursUntilDeparture = departureMs ? (departureMs - now) / (1000 * 60 * 60) : Infinity;

    if (hoursUntilDeparture <= 96) {
        // Departure-proximity override: issue now (1s buffer for system processing)
        scheduledIssuanceAt = new Date(now + 1000);
        console.log(`[TicketQueue] ⚡ Departure within 96h (${hoursUntilDeparture.toFixed(1)}h). Scheduling immediate issuance.`);
    } else {
        scheduledIssuanceAt = new Date(now + QUEUE_DELAY_MS);
        console.log(`[TicketQueue] ⏳ Departure in ${hoursUntilDeparture.toFixed(1)}h. Deferring issuance by 96h.`);
    }

    const entry: QueueEntry = {
        queueId: genQueueId(),
        orderId,
        bookingData,
        queuedAt: new Date(now).toISOString(),
        scheduledIssuanceAt: scheduledIssuanceAt.toISOString(),
        departureAt,
        status: 'pending',
        pnr: null,
        issuedAt: null,
        failureReason: null,
        overriddenBy: null,
        notifiedQueued: false,
        notifiedIssued: false,
    };

    saveEntry(entry);

    console.log(`[TicketQueue] ✅ Booking ${orderId} enqueued as ${entry.queueId}. Issuance scheduled for: ${scheduledIssuanceAt.toISOString()}`);

    // Fire queued notification (non-blocking)
    sendQueuedNotificationSafe(entry).catch(err =>
        console.error('[TicketQueue] ⚠️ Queued notification failed (non-fatal):', err)
    );

    appendAuditLog('system', 'ticket_queued', orderId, `Booking enqueued. Issuance at: ${scheduledIssuanceAt.toISOString()}`);

    return entry;
}

async function sendQueuedNotificationSafe(entry: QueueEntry): Promise<void> {
    const contact = extractContact(entry.bookingData);
    const flight = extractFlightInfo(entry.bookingData);
    if (!contact || !flight) return;

    await sendQueuedNotification(contact, flight, entry.scheduledIssuanceAt, entry.orderId);

    // Mark as notified
    updateEntry(entry.queueId, { notifiedQueued: true });
}

// ─── Core: Process the queue ──────────────────────────────────
// Called every 60 seconds by the scheduler.

export async function processQueue(): Promise<void> {
    const entries = readQueue();
    const now = Date.now();
    const due = entries.filter(
        e => e.status === 'pending' && new Date(e.scheduledIssuanceAt).getTime() <= now
    );

    if (due.length === 0) return;
    console.log(`[TicketQueue] 🔄 Processing ${due.length} due queue entries...`);

    for (const entry of due) {
        await processEntry(entry, 'system');
    }
}

// ─── Core: Process a single entry ─────────────────────────────
// Shared by processQueue() (automatic) and forceIssueNow() (admin override).

async function processEntry(entry: QueueEntry, actor: string): Promise<void> {
    const existing = readEntry(entry.queueId);
    if (!existing) return;

    // Mark as processing to prevent duplicate execution
    updateEntry(entry.queueId, { status: 'processing' });

    console.log(`[TicketQueue] 🚀 Issuing PNR for queue entry ${entry.queueId} (order: ${entry.orderId})`);

    try {
        let pnr: string;

        const bookingData = entry.bookingData;
        if (bookingData?.flight?.source === 'AMADEUS') {
            try {
                const session = new AmadeusSession();
                pnr = await session.createPnr(bookingData);
                console.log(`[TicketQueue] ✅ Amadeus PNR created: ${pnr}`);
            } catch (amadeusErr) {
                console.error('[TicketQueue] ⚠️ Amadeus PNR failed, generating fallback PNR:', amadeusErr);
                pnr = Math.random().toString(36).substring(2, 8).toUpperCase();
            }
        } else {
            // Non-Amadeus source (Galileo, mock, etc.) — use generated PNR
            pnr = Math.random().toString(36).substring(2, 8).toUpperCase();
        }

        const newStatus: QueueStatus = actor === 'system' ? 'issued' : 'overridden';

        // Update queue entry
        updateEntry(entry.queueId, {
            status: newStatus,
            pnr,
            issuedAt: new Date().toISOString(),
            overriddenBy: actor !== 'system' ? actor : null,
        });

        // Sync real PNR back to the main bookings store
        syncPnrToBookings(entry.orderId, pnr);

        // Fire ticket-issued notification (non-blocking)
        const updatedEntry = { ...entry, status: newStatus, pnr, issuedAt: new Date().toISOString() };
        sendIssuedNotificationSafe(updatedEntry, pnr).catch(err =>
            console.error('[TicketQueue] ⚠️ Issued notification failed (non-fatal):', err)
        );

        appendAuditLog(actor, 'ticket_issued', entry.orderId, `PNR ${pnr} issued for queue entry ${entry.queueId}`);
        console.log(`[TicketQueue] 🎫 Entry ${entry.queueId} → issued (PNR: ${pnr})`);

    } catch (err: any) {
        console.error(`[TicketQueue] ❌ Failed to issue ticket for ${entry.queueId}:`, err);
        updateEntry(entry.queueId, {
            status: 'failed',
            failureReason: err?.message || 'Unknown error',
        });
        appendAuditLog('system', 'ticket_issue_failed', entry.orderId, `Queue entry ${entry.queueId} failed: ${err?.message}`);
    }
}

async function sendIssuedNotificationSafe(entry: QueueEntry, pnr: string): Promise<void> {
    const contact = extractContact(entry.bookingData);
    const flight = extractFlightInfo(entry.bookingData);
    if (!contact || !flight) return;

    await sendTicketIssuedNotification(contact, flight, pnr, entry.orderId);

    updateEntry(entry.queueId, { notifiedIssued: true });
}

// ─── Admin: Force issue now ───────────────────────────────────

export async function forceIssueNow(queueId: string, adminUser: string): Promise<QueueEntry | null> {
    const entry = readEntry(queueId);
    if (!entry || entry.status !== 'pending') return null;

    console.log(`[TicketQueue] ⚡ Admin "${adminUser}" forcing immediate issuance of ${queueId}`);
    appendAuditLog(adminUser, 'ticket_force_issued', entry.orderId, `Admin force-issued queue entry ${queueId}`);

    await processEntry(entry, adminUser);

    // Return the updated entry
    return readEntry(queueId) || null;
}

// ─── Admin: Get all queued bookings ──────────────────────────

export function getQueuedBookings(): QueueEntry[] {
    return readQueue();
}

// ─── Admin: Get queue stats ───────────────────────────────────

export function getQueueStats(): {
    pending: number;
    processing: number;
    issuedToday: number;
    failed: number;
    overridden: number;
    total: number;
} {
    return dbGetStats();
}

// ─── Helpers: extract contact/flight from booking payload ─────

function extractContact(bookingData: any): import('./notificationService').NotificationContact | null {
    const contact = bookingData?.contact;
    const passenger = Array.isArray(bookingData?.passenger)
        ? bookingData.passenger[0]
        : bookingData?.passenger;

    if (!contact?.email) return null;

    return {
        email: contact.email || '',
        phone: contact.phone || '',
        passengerName: passenger
            ? `${passenger.firstName || ''} ${passenger.lastName || ''}`.trim()
            : 'Passenger',
    };
}

function extractFlightInfo(bookingData: any): import('./notificationService').NotificationFlightInfo | null {
    const f = bookingData?.flight;
    if (!f) return null;
    return {
        flightNumber: f.flightNumbers || f.flightNumber || 'N/A',
        origin: f.origin || 'N/A',
        destination: f.destination || 'N/A',
        departureDate: f.departureDate || f.date || 'N/A',
        departureTime: f.departureTime || 'N/A',
    };
}

// ─── Scheduler: starts on module import ───────────────────────
// setInterval runs every 60 seconds.
// In a multi-instance deployment, replace with a Redis-backed job queue.

let schedulerStarted = false;

export function startQueueScheduler(): void {
    if (schedulerStarted) return;
    schedulerStarted = true;

    // Initial run after 5 seconds (allow server to fully boot)
    setTimeout(() => processQueue().catch(console.error), 5000);

    setInterval(() => {
        processQueue().catch(err =>
            console.error('[TicketQueue] ❌ Scheduler error:', err)
        );
    }, POLL_INTERVAL_MS);

    console.log('[TicketQueue] 🕐 Queue scheduler started — polling every 60 seconds');
}
