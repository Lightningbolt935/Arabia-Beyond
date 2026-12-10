import path from 'path';
import fs from 'fs';

const { DatabaseSync } = require('node:sqlite') as any;

const DB_DIR = path.join(__dirname, '..', 'data');
const DB_PATH = path.join(DB_DIR, 'bookings.db');
const JSON_PATH = path.join(DB_DIR, 'bookings.json');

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
        CREATE TABLE IF NOT EXISTS bookings (
            orderId TEXT PRIMARY KEY,
            bookingData TEXT NOT NULL,
            queuedAt TEXT,
            pnr TEXT,
            ticketIssuedAt TEXT,
            totalPrice REAL,
            route TEXT,
            departureMonth INTEGER,
            createdAt TEXT NOT NULL DEFAULT (datetime('now'))
        )
    `);
    database.exec(`
        CREATE INDEX IF NOT EXISTS idx_bookings_pnr ON bookings(pnr)
    `);
    
    // Check if migration from JSON is needed
    if (fs.existsSync(JSON_PATH)) {
        try {
            const rowCount = (database.prepare('SELECT COUNT(*) as count FROM bookings').get() as any).count;
            if (rowCount === 0) {
                console.log('[BookingsDB] 🔄 Starting JSON to SQLite migration...');
                const raw = fs.readFileSync(JSON_PATH, 'utf-8');
                const bookingsMap = JSON.parse(raw);
                
                const insertStmt = database.prepare(`
                    INSERT INTO bookings (
                        orderId, bookingData, queuedAt, pnr, ticketIssuedAt, 
                        totalPrice, route, departureMonth
                    ) VALUES (
                        :orderId, :bookingData, :queuedAt, :pnr, :ticketIssuedAt, 
                        :totalPrice, :route, :departureMonth
                    )
                `);
                insertStmt.setAllowBareNamedParameters(true);

                database.exec('BEGIN TRANSACTION');
                
                for (const [orderId, data] of Object.entries(bookingsMap)) {
                    const booking: any = data;
                    const price = parseFloat(booking?.flight?.price) || 0;
                    
                    const origin = booking?.flight?.origin || 'UNK';
                    const dest = booking?.flight?.destination || 'UNK';
                    const route = `${origin}-${dest}`;

                    let dateStr = booking.queuedAt || booking.ticketIssuedAt || booking?.flight?.departureDate;
                    let departureMonth = -1;
                    if (dateStr) {
                        const date = new Date(dateStr);
                        if (!isNaN(date.getTime())) {
                            departureMonth = date.getMonth(); // 0-11
                        }
                    }

                    insertStmt.run({
                        orderId,
                        bookingData: JSON.stringify(booking),
                        queuedAt: booking.queuedAt || null,
                        pnr: booking.pnr || null,
                        ticketIssuedAt: booking.ticketIssuedAt || null,
                        totalPrice: price,
                        route,
                        departureMonth
                    });
                }
                
                database.exec('COMMIT');
                
                // Rename JSON to indicate successful migration
                fs.renameSync(JSON_PATH, JSON_PATH + '.migrated');
                console.log('[BookingsDB] ✅ Successfully migrated bookings to SQLite and backed up old JSON.');
            }
        } catch (err) {
            console.error('[BookingsDB] ❌ Failed to migrate JSON to SQLite:', err);
            try { database.exec('ROLLBACK'); } catch {}
        }
    }
}

export function dbInsertBooking(orderId: string, bookingData: any): void {
    const database = getDb();
    
    const price = parseFloat(bookingData?.flight?.price) || 0;
    const origin = bookingData?.flight?.origin || 'UNK';
    const dest = bookingData?.flight?.destination || 'UNK';
    const route = `${origin}-${dest}`;

    let dateStr = bookingData.queuedAt || bookingData.ticketIssuedAt || bookingData?.flight?.departureDate;
    let departureMonth = -1;
    if (dateStr) {
        const date = new Date(dateStr);
        if (!isNaN(date.getTime())) {
            departureMonth = date.getMonth();
        }
    }

    const stmt = database.prepare(`
        INSERT OR REPLACE INTO bookings (
            orderId, bookingData, queuedAt, pnr, ticketIssuedAt, 
            totalPrice, route, departureMonth
        ) VALUES (
            :orderId, :bookingData, :queuedAt, :pnr, :ticketIssuedAt, 
            :totalPrice, :route, :departureMonth
        )
    `);
    stmt.setAllowBareNamedParameters(true);
    stmt.run({
        orderId,
        bookingData: JSON.stringify(bookingData),
        queuedAt: bookingData.queuedAt || null,
        pnr: bookingData.pnr || null,
        ticketIssuedAt: bookingData.ticketIssuedAt || null,
        totalPrice: price,
        route,
        departureMonth
    });
}

export function dbGetBooking(orderId: string): any | undefined {
    const database = getDb();
    const stmt = database.prepare('SELECT bookingData FROM bookings WHERE orderId = ?');
    const row = stmt.get(orderId) as any;
    if (row && row.bookingData) {
        try {
            return JSON.parse(row.bookingData);
        } catch {
            return undefined;
        }
    }
    return undefined;
}

export function dbUpdateBookingPnr(orderId: string, pnr: string): void {
    const database = getDb();
    const now = new Date().toISOString();
    
    // Also update the nested JSON payload
    const existing = dbGetBooking(orderId);
    if (existing) {
        existing.pnr = pnr;
        existing.ticketIssuedAt = now;
        const stmt = database.prepare(`
            UPDATE bookings 
            SET pnr = :pnr, ticketIssuedAt = :ticketIssuedAt, bookingData = :bookingData 
            WHERE orderId = :orderId
        `);
        stmt.setAllowBareNamedParameters(true);
        stmt.run({
            pnr,
            ticketIssuedAt: now,
            bookingData: JSON.stringify(existing),
            orderId
        });
        console.log(`[BookingsDB] 💾 PNR ${pnr} updated in SQLite for order ${orderId}`);
    } else {
        const stmt = database.prepare(`
            UPDATE bookings 
            SET pnr = :pnr, ticketIssuedAt = :ticketIssuedAt 
            WHERE orderId = :orderId
        `);
        stmt.setAllowBareNamedParameters(true);
        stmt.run({
            pnr,
            ticketIssuedAt: now,
            orderId
        });
        console.log(`[BookingsDB] 💾 PNR ${pnr} updated (partial record) in SQLite for order ${orderId}`);
    }
}

export function dbGetBookingsAnalyticsData() {
    const database = getDb();
    
    const countRow = database.prepare('SELECT COUNT(*) as count FROM bookings').get() as any;
    const totalBookings = countRow ? countRow.count : 0;
    
    const revRow = database.prepare('SELECT SUM(totalPrice) as sum FROM bookings').get() as any;
    const totalRevenue = revRow && revRow.sum ? revRow.sum : 0;
    
    // Loyalty Members = Unique Emails from bookings
    let loyaltyMembers = 0;
    try {
        const emailRow = database.prepare(`
            SELECT COUNT(DISTINCT json_extract(bookingData, '$.contact.email')) as count 
            FROM bookings 
            WHERE json_extract(bookingData, '$.contact.email') IS NOT NULL
        `).get() as any;
        loyaltyMembers = emailRow ? emailRow.count : 0;
    } catch (e) {
        console.warn('[BookingsDB] Could not compute loyalty members:', e);
    }
    
    const routeRows = database.prepare(`
        SELECT route, COUNT(*) as count 
        FROM bookings 
        GROUP BY route 
        ORDER BY count DESC 
        LIMIT 5
    `).all() as any[];
    
    const monthRows = database.prepare(`
        SELECT departureMonth, COUNT(*) as count, SUM(totalPrice) as rev 
        FROM bookings 
        WHERE departureMonth >= 0 AND departureMonth <= 11 
        GROUP BY departureMonth
    `).all() as any[];
    
    const monthlyBookings = new Array(12).fill(0);
    const revenueByMonth = new Array(12).fill(0);
    
    monthRows.forEach((row: any) => {
        monthlyBookings[row.departureMonth] = row.count;
        revenueByMonth[row.departureMonth] = Math.round(row.rev || 0);
    });
    
    return {
        totalBookings,
        totalRevenue: Math.round(totalRevenue),
        loyaltyMembers,
        topRoutes: routeRows.map((r: any) => ({ route: r.route, count: r.count })),
        monthlyBookings,
        revenueByMonth
    };
}
