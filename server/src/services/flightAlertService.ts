import odoo, { isOdooConfigured } from './odooService';

// ──────────────────────────────────────────────────────────────
// Flight Alert Service — Email alerts for delays & schedule changes
// ──────────────────────────────────────────────────────────────
// Uses Odoo as the data store (x_flight_alert model) and email
// dispatch engine. When Odoo is not configured, returns graceful
// errors so the server keeps running.

// ─── Types ───────────────────────────────────────────────────

export interface FlightAlertSubscription {
    email: string;
    flightNumber: string;
    departureDate: string;       // YYYY-MM-DD
    passengerName?: string;
}

export interface FlightStatus {
    flightNumber: string;
    status: 'on_time' | 'delayed' | 'cancelled' | 'diverted' | 'scheduled' | 'unknown';
    scheduledDeparture?: string;
    estimatedDeparture?: string;
    delayMinutes?: number;
    gate?: string;
    terminal?: string;
    lastChecked: string;
    details?: string;
}

export type AlertType = 'delay' | 'schedule_change' | 'cancellation' | 'gate_change';

// ─── Helper: ensure Odoo is ready ────────────────────────────

function assertOdoo() {
    if (!isOdooConfigured()) {
        throw new Error('Odoo is not configured. Add ODOO_URL, ODOO_DB, ODOO_USER, and ODOO_API_KEY to .env');
    }
}

// ─── Find or create a partner in Odoo ────────────────────────

async function findOrCreatePartner(email: string, name?: string): Promise<number> {
    const existing = await odoo.searchRead('res.partner', [['email', '=', email]], ['id'], { limit: 1 });
    if (existing.length > 0) return existing[0].id;

    return odoo.create('res.partner', {
        name: name || email.split('@')[0],
        email,
        customer_rank: 1,
        comment: 'Created automatically by Arabia Beyond Flight Alerts',
    });
}

// ─── Subscribe to flight alerts ──────────────────────────────

export async function subscribeToAlerts(sub: FlightAlertSubscription) {
    assertOdoo();

    const partnerId = await findOrCreatePartner(sub.email, sub.passengerName);

    // Check if subscription already exists
    const existing = await odoo.searchRead(
        'x_flight_alert',
        [
            ['x_partner_id', '=', partnerId],
            ['x_flight_number', '=', sub.flightNumber],
            ['x_departure_date', '=', sub.departureDate],
        ],
        ['id'],
        { limit: 1 }
    );

    if (existing.length > 0) {
        // Reactivate if it was deactivated
        await odoo.write('x_flight_alert', [existing[0].id], {
            x_active: true,
            x_last_status: 'subscribed',
        });
        return { id: existing[0].id, status: 'reactivated', partnerId };
    }

    const alertId = await odoo.create('x_flight_alert', {
        x_name: `Alert: ${sub.flightNumber} on ${sub.departureDate}`,
        x_partner_id: partnerId,
        x_flight_number: sub.flightNumber.toUpperCase(),
        x_departure_date: sub.departureDate,
        x_active: true,
        x_last_status: 'subscribed',
        x_passenger_name: sub.passengerName || '',
    });

    return { id: alertId, status: 'subscribed', partnerId };
}

// ─── Unsubscribe from flight alerts ──────────────────────────

export async function unsubscribeFromAlerts(email: string, flightNumber: string) {
    assertOdoo();

    const partner = await odoo.searchRead('res.partner', [['email', '=', email]], ['id'], { limit: 1 });
    if (partner.length === 0) return { status: 'not_found' };

    const alerts = await odoo.search('x_flight_alert', [
        ['x_partner_id', '=', partner[0].id],
        ['x_flight_number', '=', flightNumber.toUpperCase()],
        ['x_active', '=', true],
    ]);

    if (alerts.length === 0) return { status: 'not_found' };

    await odoo.write('x_flight_alert', alerts, {
        x_active: false,
        x_last_status: 'unsubscribed',
    });

    return { status: 'unsubscribed', count: alerts.length };
}

// ─── Get subscriptions for an email ──────────────────────────

export async function getSubscriptions(email: string) {
    assertOdoo();

    const partner = await odoo.searchRead('res.partner', [['email', '=', email]], ['id'], { limit: 1 });
    if (partner.length === 0) return [];

    return odoo.searchRead(
        'x_flight_alert',
        [
            ['x_partner_id', '=', partner[0].id],
            ['x_active', '=', true],
        ],
        ['x_flight_number', 'x_departure_date', 'x_last_status', 'x_passenger_name', 'create_date'],
        { order: 'x_departure_date asc' }
    );
}

// ─── Simulate flight status check ────────────────────────────
// In production, this would call Amadeus Flight Status API.
// For now, it returns a mock/simulated status.

export async function checkFlightStatus(flightNumber: string): Promise<FlightStatus> {
    // TODO: Integrate with Amadeus Flight Status API when available
    // For now, return a simulated status based on the flight number
    const statuses: Array<FlightStatus['status']> = ['on_time', 'delayed', 'scheduled'];
    const hash = flightNumber.split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
    const simStatus = statuses[hash % statuses.length];

    return {
        flightNumber: flightNumber.toUpperCase(),
        status: simStatus,
        scheduledDeparture: new Date().toISOString(),
        estimatedDeparture: simStatus === 'delayed'
            ? new Date(Date.now() + 45 * 60 * 1000).toISOString()
            : undefined,
        delayMinutes: simStatus === 'delayed' ? 45 : 0,
        lastChecked: new Date().toISOString(),
        details: simStatus === 'delayed'
            ? 'Flight delayed due to air traffic control restrictions'
            : simStatus === 'on_time'
                ? 'Flight operating on schedule'
                : 'Flight is scheduled to depart',
    };
}

// ─── Send alert email via Odoo ───────────────────────────────

export async function sendAlertEmail(
    alertId: number,
    alertType: AlertType,
    flightStatus: FlightStatus
) {
    assertOdoo();

    // Read the alert details
    const alerts = await odoo.read('x_flight_alert', [alertId], [
        'x_partner_id', 'x_flight_number', 'x_departure_date', 'x_passenger_name'
    ]);

    if (alerts.length === 0) throw new Error(`Alert ${alertId} not found`);
    const alert = alerts[0];

    // Read the partner's email
    const partnerId = Array.isArray(alert.x_partner_id) ? alert.x_partner_id[0] : alert.x_partner_id;
    const partners = await odoo.read('res.partner', [partnerId], ['email', 'name']);
    if (partners.length === 0) throw new Error('Partner not found');

    const partner = partners[0];

    // Create an email via mail.mail in Odoo
    const subjectMap: Record<AlertType, string> = {
        delay: `⚠️ Flight ${alert.x_flight_number} Delayed`,
        schedule_change: `📅 Flight ${alert.x_flight_number} Schedule Changed`,
        cancellation: `❌ Flight ${alert.x_flight_number} Cancelled`,
        gate_change: `🚪 Flight ${alert.x_flight_number} Gate Changed`,
    };

    const bodyHtml = buildAlertEmailBody(alertType, alert, flightStatus, partner.name);

    const mailId = await odoo.create('mail.mail', {
        subject: subjectMap[alertType],
        body_html: bodyHtml,
        email_from: 'alerts@arabiabeyond.com',
        email_to: partner.email,
        auto_delete: true,
    });

    // Send the email immediately
    try {
        // Odoo's mail.mail has a send() method via execute
        const { db, apiKey } = getConfig();
        const uid = await odoo.authenticate();
        // We call send directly
        await odoo.write('mail.mail', [mailId], { state: 'outgoing' });
    } catch (e) {
        // Email will be sent by Odoo's cron scheduler
        console.warn('Could not force-send email, Odoo cron will handle it:', (e as Error).message);
    }

    // Update alert status
    await odoo.write('x_flight_alert', [alertId], {
        x_last_status: `alert_sent_${alertType}`,
    });

    return { mailId, recipient: partner.email, alertType };
}

function getConfig() {
    return {
        db: process.env.ODOO_DB || '',
        apiKey: process.env.ODOO_API_KEY || '',
    };
}

// ─── Email body builder ──────────────────────────────────────

function buildAlertEmailBody(
    alertType: AlertType,
    alert: any,
    status: FlightStatus,
    passengerName: string
): string {
    const brandColor = '#064E3B';
    const accentColor = '#D4AF37';

    const statusDetails = alertType === 'delay'
        ? `<p style="font-size:16px;color:#dc2626;font-weight:bold;">
         Delayed by ${status.delayMinutes || 0} minutes
       </p>
       <p style="color:#666;">New estimated departure: ${status.estimatedDeparture ? new Date(status.estimatedDeparture).toLocaleString() : 'TBD'}</p>`
        : alertType === 'cancellation'
            ? `<p style="font-size:16px;color:#dc2626;font-weight:bold;">This flight has been cancelled</p>`
            : alertType === 'gate_change'
                ? `<p style="font-size:16px;color:#2563eb;font-weight:bold;">Gate changed to: ${status.gate || 'TBD'}</p>`
                : `<p style="font-size:16px;color:#2563eb;font-weight:bold;">The schedule for this flight has been updated</p>`;

    return `
    <div style="max-width:600px;margin:0 auto;font-family:Arial,sans-serif;">
      <div style="background:${brandColor};padding:24px;text-align:center;">
        <h1 style="color:${accentColor};margin:0;font-size:24px;">Arabia Beyond</h1>
        <p style="color:#fff;margin:8px 0 0;font-size:14px;">Flight Status Alert</p>
      </div>
      <div style="padding:32px;background:#fff;border:1px solid #e2e8f0;">
        <p style="font-size:16px;color:#333;">Dear ${passengerName},</p>
        <div style="background:#f8fafc;border-radius:12px;padding:20px;margin:20px 0;border-left:4px solid ${accentColor};">
          <h2 style="margin:0 0 12px;color:${brandColor};font-size:20px;">
            Flight ${alert.x_flight_number}
          </h2>
          <p style="color:#666;margin:4px 0;">Date: ${alert.x_departure_date}</p>
          ${statusDetails}
          ${status.details ? `<p style="color:#888;font-size:14px;margin-top:12px;">${status.details}</p>` : ''}
        </div>
        <p style="color:#666;font-size:14px;">
          This is an automated alert from Arabia Beyond. For assistance, please contact our support team.
        </p>
      </div>
      <div style="background:#f1f5f9;padding:16px;text-align:center;font-size:12px;color:#94a3b8;">
        <p style="margin:0;">© ${new Date().getFullYear()} Arabia Beyond. All rights reserved.</p>
        <p style="margin:4px 0 0;">You received this alert because you subscribed to flight updates.</p>
      </div>
    </div>
  `;
}

// ─── Process all active alerts (cron-style) ──────────────────

export async function processAllAlerts() {
    assertOdoo();

    const activeAlerts = await odoo.searchRead(
        'x_flight_alert',
        [['x_active', '=', true]],
        ['id', 'x_flight_number', 'x_departure_date', 'x_last_status'],
        { limit: 100 }
    );

    const results = [];

    for (const alert of activeAlerts) {
        try {
            const status = await checkFlightStatus(alert.x_flight_number);

            // Only send alerts for delays and cancellations
            if (status.status === 'delayed' && !alert.x_last_status?.includes('delay')) {
                const result = await sendAlertEmail(alert.id, 'delay', status);
                results.push({ alertId: alert.id, ...result });
            } else if (status.status === 'cancelled' && !alert.x_last_status?.includes('cancellation')) {
                const result = await sendAlertEmail(alert.id, 'cancellation', status);
                results.push({ alertId: alert.id, ...result });
            }

            // Deactivate alerts for past flights
            const depDate = new Date(alert.x_departure_date);
            if (depDate < new Date(Date.now() - 24 * 60 * 60 * 1000)) {
                await odoo.write('x_flight_alert', [alert.id], {
                    x_active: false,
                    x_last_status: 'expired',
                });
            }
        } catch (err) {
            console.error(`Failed to process alert ${alert.id}:`, (err as Error).message);
            results.push({ alertId: alert.id, error: (err as Error).message });
        }
    }

    return { processed: activeAlerts.length, alerts: results };
}

export default {
    subscribeToAlerts,
    unsubscribeFromAlerts,
    getSubscriptions,
    checkFlightStatus,
    sendAlertEmail,
    processAllAlerts,
};
