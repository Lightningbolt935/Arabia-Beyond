// ──────────────────────────────────────────────────────────────
// Notification Service
// ──────────────────────────────────────────────────────────────
// Handles two notification points in the 96-hour queue engine:
//   1. sendQueuedNotification  — booking confirmed, ticket queued
//   2. sendTicketIssuedNotification — PNR finalised, ticket ready
//
// Uses the exact same Twilio + Odoo email pattern as otpService.ts.
// Console-log fallback if neither is configured.
//
// ─── DATABASE MIGRATION NOTE ───────────────────────────────────
// This file has no persistence dependency. Nothing to change when
// switching from JSON to a database.
// ──────────────────────────────────────────────────────────────

import twilio from 'twilio';
import { isOdooConfigured, create } from './odooService';

// ─── Twilio setup (same pattern as otpService) ────────────────
const TWILIO_ACCOUNT_SID = process.env.TWILIO_ACCOUNT_SID;
const TWILIO_AUTH_TOKEN = process.env.TWILIO_AUTH_TOKEN;
const TWILIO_PHONE_NUMBER = process.env.TWILIO_PHONE_NUMBER;

const isTwilioConfigured = () =>
    !!(TWILIO_ACCOUNT_SID && TWILIO_AUTH_TOKEN && TWILIO_PHONE_NUMBER);

const twilioClient = isTwilioConfigured()
    ? twilio(TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN)
    : null;

// ─── Types ───────────────────────────────────────────────────

export interface NotificationContact {
    email: string;
    phone: string;
    passengerName: string;
}

export interface NotificationFlightInfo {
    flightNumber: string;
    origin: string;
    destination: string;
    departureDate: string;
    departureTime: string;
}

// ─── 1. Queued Notification ──────────────────────────────────
// Sent immediately after payment capture when booking is enqueued.
// Tells the user their booking is confirmed but ticket is processing.

export async function sendQueuedNotification(
    contact: NotificationContact,
    flight: NotificationFlightInfo,
    scheduledIssuanceAt: string, // ISO string
    bookingRef: string
): Promise<void> {
    const issuanceDate = new Date(scheduledIssuanceAt).toLocaleString('en-GB', {
        day: '2-digit', month: 'short', year: 'numeric',
        hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Riyadh',
    });

    const subject = `✈️ Booking Confirmed – ${flight.origin} → ${flight.destination} (${bookingRef})`;
    const emailBody = buildQueuedEmailHtml(contact.passengerName, flight, issuanceDate, bookingRef);
    const smsBody = `Arabia Beyond: Booking ${bookingRef} confirmed! Flight ${flight.flightNumber} ${flight.origin}→${flight.destination} on ${flight.departureDate}. Your e-ticket will be issued by ${issuanceDate}. Reply HELP for info.`;

    await Promise.all([
        sendEmail(contact.email, subject, emailBody),
        sendSms(contact.phone, smsBody),
    ]);

    console.log(`[Notification] ✅ Queued notification sent for booking ${bookingRef} to ${contact.email}`);
}

// ─── 2. Ticket Issued Notification ───────────────────────────
// Sent when the queue engine finalises the PNR (after 96h or on override).

export async function sendTicketIssuedNotification(
    contact: NotificationContact,
    flight: NotificationFlightInfo,
    pnr: string,
    bookingRef: string
): Promise<void> {
    const subject = `🎫 Your E-Ticket is Ready – ${flight.origin} → ${flight.destination} (${pnr})`;
    const emailBody = buildIssuedEmailHtml(contact.passengerName, flight, pnr, bookingRef);
    const smsBody = `Arabia Beyond: Your e-ticket is ready! PNR: ${pnr}. Flight ${flight.flightNumber} ${flight.origin}→${flight.destination} on ${flight.departureDate} at ${flight.departureTime}. Log in to download your ticket.`;

    await Promise.all([
        sendEmail(contact.email, subject, emailBody),
        sendSms(contact.phone, smsBody),
    ]);

    console.log(`[Notification] ✅ Ticket issued notification sent for PNR ${pnr} to ${contact.email}`);
}

// ─── Internal Email/SMS helpers ───────────────────────────────

async function sendEmail(to: string, subject: string, bodyHtml: string): Promise<void> {
    if (isOdooConfigured()) {
        try {
            await create('mail.mail', {
                subject,
                body_html: bodyHtml,
                email_from: 'bookings@arabiabeyond.com',
                email_to: to,
                auto_delete: false,
            });
            console.log(`[Notification] 📧 Email sent via Odoo to ${to}`);
            return;
        } catch (err) {
            console.warn('[Notification] Odoo email failed, falling back to log:', (err as Error).message);
        }
    }

    // Console fallback
    console.log(`\n╔══════════════════════════════════════════════════╗`);
    console.log(`║  EMAIL NOTIFICATION → ${to}`);
    console.log(`║  Subject: ${subject}`);
    console.log(`╚══════════════════════════════════════════════════╝\n`);
}

async function sendSms(phone: string, body: string): Promise<void> {
    if (!phone || phone.trim() === '') return;

    if (isTwilioConfigured() && twilioClient) {
        try {
            await twilioClient.messages.create({ body, from: TWILIO_PHONE_NUMBER, to: phone });
            console.log(`[Notification] 📱 SMS sent via Twilio to ${maskPhone(phone)}`);
            return;
        } catch (err: any) {
            console.warn('[Notification] Twilio SMS failed, falling back to log:', err.message);
        }
    }

    // Console fallback
    console.log(`\n╔══════════════════════════════════════════════════╗`);
    console.log(`║  SMS NOTIFICATION → ${maskPhone(phone)}`);
    console.log(`║  ${body.substring(0, 80)}...`);
    console.log(`╚══════════════════════════════════════════════════╝\n`);
}

function maskPhone(phone: string): string {
    if (phone.length <= 4) return '****';
    return '****' + phone.slice(-4);
}

// ─── Email HTML builders ──────────────────────────────────────

function brandHeader(title: string, subtitle: string): string {
    return `
    <div style="background:#064E3B;padding:24px 32px;text-align:center;">
        <h1 style="color:#D4AF37;margin:0;font-size:22px;font-family:Arial,sans-serif;">Arabia Beyond</h1>
        <p style="color:#cbd5e1;margin:6px 0 0;font-size:13px;font-family:Arial,sans-serif;">${title}</p>
        <p style="color:#e2e8f0;margin:4px 0 0;font-size:11px;font-family:Arial,sans-serif;">${subtitle}</p>
    </div>`;
}

function flightRow(label: string, value: string): string {
    return `<tr><td style="padding:6px 0;color:#64748b;font-size:13px;font-family:Arial,sans-serif;">${label}</td><td style="font-weight:bold;font-size:13px;color:#064E3B;font-family:Arial,sans-serif;">${value}</td></tr>`;
}

function buildQueuedEmailHtml(
    name: string,
    flight: NotificationFlightInfo,
    issuanceDate: string,
    bookingRef: string
): string {
    return `
    <div style="max-width:600px;margin:0 auto;font-family:Arial,sans-serif;background:#f8fafc;">
        ${brandHeader('Booking Confirmed', 'Your seat is secured')}
        <div style="padding:32px;background:#fff;border:1px solid #e2e8f0;">
            <p style="font-size:16px;color:#064E3B;margin-bottom:8px;">Dear ${name},</p>
            <p style="color:#475569;font-size:14px;line-height:1.6;">Great news! Your booking has been confirmed and your payment has been processed successfully. Your e-ticket is currently being prepared and will be issued to you shortly.</p>
            
            <div style="background:#fefce8;border:2px solid #D4AF37;border-radius:12px;padding:20px;margin:24px 0;">
                <div style="font-size:12px;font-weight:bold;text-transform:uppercase;letter-spacing:0.1em;color:#92400e;margin-bottom:8px;">📋 E-Ticket Issuance Notice</div>
                <p style="color:#78350f;font-size:14px;margin:0;">Your e-ticket will be issued by <strong>${issuanceDate} (KSA Time)</strong>. You'll receive another notification the moment it's ready.</p>
            </div>

            <div style="background:#f8fafc;border-radius:12px;padding:20px;margin:20px 0;border-left:4px solid #D4AF37;">
                <table style="width:100%;">
                    ${flightRow('Booking Ref:', bookingRef)}
                    ${flightRow('Flight:', flight.flightNumber)}
                    ${flightRow('Route:', `${flight.origin} → ${flight.destination}`)}
                    ${flightRow('Date:', flight.departureDate)}
                    ${flightRow('Departure:', flight.departureTime)}
                </table>
            </div>

            <p style="color:#64748b;font-size:13px;line-height:1.6;">Please arrive at the airport at least <strong>2 hours</strong> before departure for domestic flights and <strong>3 hours</strong> for international flights.</p>
            <p style="color:#64748b;font-size:13px;">For assistance: <strong>+966 11 510 0000</strong></p>
        </div>
        <div style="background:#f1f5f9;padding:16px;text-align:center;font-size:11px;color:#94a3b8;">
            © ${new Date().getFullYear()} Arabia Beyond. All rights reserved.
        </div>
    </div>`;
}

function buildIssuedEmailHtml(
    name: string,
    flight: NotificationFlightInfo,
    pnr: string,
    bookingRef: string
): string {
    return `
    <div style="max-width:600px;margin:0 auto;font-family:Arial,sans-serif;background:#f8fafc;">
        ${brandHeader('🎫 Your E-Ticket is Ready', 'Log in to download your ticket')}
        <div style="padding:32px;background:#fff;border:1px solid #e2e8f0;">
            <p style="font-size:16px;color:#064E3B;margin-bottom:8px;">Dear ${name},</p>
            <p style="color:#475569;font-size:14px;line-height:1.6;">Your e-ticket has been issued and is ready to download from your Arabia Beyond account.</p>

            <div style="background:#f0fdf4;border:2px solid #22c55e;border-radius:12px;padding:20px;margin:24px 0;text-align:center;">
                <div style="font-size:12px;font-weight:bold;text-transform:uppercase;letter-spacing:0.1em;color:#15803d;margin-bottom:8px;">Your PNR / Booking Reference</div>
                <div style="font-size:36px;font-weight:900;letter-spacing:8px;color:#064E3B;font-family:'Courier New',monospace;">${pnr}</div>
            </div>

            <div style="background:#f8fafc;border-radius:12px;padding:20px;margin:20px 0;border-left:4px solid #22c55e;">
                <table style="width:100%;">
                    ${flightRow('Booking Ref:', bookingRef)}
                    ${flightRow('Flight:', flight.flightNumber)}
                    ${flightRow('Route:', `${flight.origin} → ${flight.destination}`)}
                    ${flightRow('Date:', flight.departureDate)}
                    ${flightRow('Departure:', flight.departureTime)}
                </table>
            </div>

            <div style="text-align:center;margin:24px 0;">
                <a href="https://arabiabeyond.com/my-trips" style="background:#D4AF37;color:#022C22;padding:14px 32px;border-radius:10px;font-weight:bold;font-size:14px;text-decoration:none;display:inline-block;">Download My E-Ticket →</a>
            </div>

            <p style="color:#64748b;font-size:13px;">For assistance: <strong>+966 11 510 0000</strong></p>
        </div>
        <div style="background:#f1f5f9;padding:16px;text-align:center;font-size:11px;color:#94a3b8;">
            © ${new Date().getFullYear()} Arabia Beyond. All rights reserved.
        </div>
    </div>`;
}
