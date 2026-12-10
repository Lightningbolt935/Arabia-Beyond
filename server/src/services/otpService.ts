// ──────────────────────────────────────────────────────────────
// OTP Verification Service
// ──────────────────────────────────────────────────────────────
// In-memory OTP store (production should use Redis or a database).
// Sends OTP via Odoo email or logs SMS to console.
// Designed to be plug-and-play: works standalone even without Odoo.

import { isOdooConfigured, create } from './odooService';
import twilio from 'twilio';

// ─── Twilio Initialization ─────────────────────────────────────
const TWILIO_ACCOUNT_SID = process.env.TWILIO_ACCOUNT_SID;
const TWILIO_AUTH_TOKEN = process.env.TWILIO_AUTH_TOKEN;
const TWILIO_PHONE_NUMBER = process.env.TWILIO_PHONE_NUMBER;

const isTwilioConfigured = () => {
    return !!(TWILIO_ACCOUNT_SID && TWILIO_AUTH_TOKEN && TWILIO_PHONE_NUMBER);
};

const twilioClient = isTwilioConfigured()
    ? twilio(TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN)
    : null;

// ─── Types ───────────────────────────────────────────────────

export interface OtpEntry {
    code: string;
    expiresAt: number;       // Unix timestamp
    attempts: number;
    verified: boolean;
    channel: 'email' | 'sms';
}

// ─── Country codes with phone number lengths ─────────────────

export interface CountryPhoneInfo {
    name: string;
    code: string;          // ISO 3166-1 alpha-2
    dialCode: string;      // e.g. "+91"
    flag: string;          // emoji flag
    phoneLength: number;   // expected digit count (without dial code)
    format?: string;       // display format hint
}

export const COUNTRY_PHONE_DATA: CountryPhoneInfo[] = [
    { name: 'United Kingdom', code: 'GB', dialCode: '+44', flag: '🇬🇧', phoneLength: 10, format: 'XXXX XXXXXX' },
    { name: 'India', code: 'IN', dialCode: '+91', flag: '🇮🇳', phoneLength: 10, format: 'XXXXX XXXXX' },
    { name: 'United States', code: 'US', dialCode: '+1', flag: '🇺🇸', phoneLength: 10, format: '(XXX) XXX-XXXX' },
    { name: 'United Arab Emirates', code: 'AE', dialCode: '+971', flag: '🇦🇪', phoneLength: 9, format: 'XX XXX XXXX' },
    { name: 'Saudi Arabia', code: 'SA', dialCode: '+966', flag: '🇸🇦', phoneLength: 9, format: 'XX XXX XXXX' },
    { name: 'Canada', code: 'CA', dialCode: '+1', flag: '🇨🇦', phoneLength: 10, format: '(XXX) XXX-XXXX' },
    { name: 'Australia', code: 'AU', dialCode: '+61', flag: '🇦🇺', phoneLength: 9, format: 'XXX XXX XXX' },
    { name: 'Germany', code: 'DE', dialCode: '+49', flag: '🇩🇪', phoneLength: 11, format: 'XXXX XXXXXXX' },
    { name: 'France', code: 'FR', dialCode: '+33', flag: '🇫🇷', phoneLength: 9, format: 'X XX XX XX XX' },
    { name: 'Italy', code: 'IT', dialCode: '+39', flag: '🇮🇹', phoneLength: 10, format: 'XXX XXX XXXX' },
    { name: 'Spain', code: 'ES', dialCode: '+34', flag: '🇪🇸', phoneLength: 9, format: 'XXX XXX XXX' },
    { name: 'Turkey', code: 'TR', dialCode: '+90', flag: '🇹🇷', phoneLength: 10, format: 'XXX XXX XXXX' },
    { name: 'Singapore', code: 'SG', dialCode: '+65', flag: '🇸🇬', phoneLength: 8, format: 'XXXX XXXX' },
    { name: 'Malaysia', code: 'MY', dialCode: '+60', flag: '🇲🇾', phoneLength: 10, format: 'XX XXXX XXXX' },
    { name: 'Thailand', code: 'TH', dialCode: '+66', flag: '🇹🇭', phoneLength: 9, format: 'XX XXX XXXX' },
    { name: 'Japan', code: 'JP', dialCode: '+81', flag: '🇯🇵', phoneLength: 10, format: 'XX XXXX XXXX' },
    { name: 'South Korea', code: 'KR', dialCode: '+82', flag: '🇰🇷', phoneLength: 10, format: 'XX XXXX XXXX' },
    { name: 'China', code: 'CN', dialCode: '+86', flag: '🇨🇳', phoneLength: 11, format: 'XXX XXXX XXXX' },
    { name: 'Indonesia', code: 'ID', dialCode: '+62', flag: '🇮🇩', phoneLength: 11, format: 'XXX XXXX XXXX' },
    { name: 'Pakistan', code: 'PK', dialCode: '+92', flag: '🇵🇰', phoneLength: 10, format: 'XXX XXXXXXX' },
    { name: 'Bangladesh', code: 'BD', dialCode: '+880', flag: '🇧🇩', phoneLength: 10, format: 'XXXX XXXXXX' },
    { name: 'Sri Lanka', code: 'LK', dialCode: '+94', flag: '🇱🇰', phoneLength: 9, format: 'XX XXX XXXX' },
    { name: 'Nepal', code: 'NP', dialCode: '+977', flag: '🇳🇵', phoneLength: 10, format: 'XXXX XXXXXX' },
    { name: 'Nigeria', code: 'NG', dialCode: '+234', flag: '🇳🇬', phoneLength: 10, format: 'XXX XXX XXXX' },
    { name: 'South Africa', code: 'ZA', dialCode: '+27', flag: '🇿🇦', phoneLength: 9, format: 'XX XXX XXXX' },
    { name: 'Egypt', code: 'EG', dialCode: '+20', flag: '🇪🇬', phoneLength: 10, format: 'XX XXXX XXXX' },
    { name: 'Kenya', code: 'KE', dialCode: '+254', flag: '🇰🇪', phoneLength: 9, format: 'XXX XXXXXX' },
    { name: 'Brazil', code: 'BR', dialCode: '+55', flag: '🇧🇷', phoneLength: 11, format: '(XX) XXXXX-XXXX' },
    { name: 'Mexico', code: 'MX', dialCode: '+52', flag: '🇲🇽', phoneLength: 10, format: 'XX XXXX XXXX' },
    { name: 'Russia', code: 'RU', dialCode: '+7', flag: '🇷🇺', phoneLength: 10, format: 'XXX XXX XX XX' },
    { name: 'Philippines', code: 'PH', dialCode: '+63', flag: '🇵🇭', phoneLength: 10, format: 'XXX XXX XXXX' },
    { name: 'Vietnam', code: 'VN', dialCode: '+84', flag: '🇻🇳', phoneLength: 9, format: 'XX XXX XXXX' },
    { name: 'Netherlands', code: 'NL', dialCode: '+31', flag: '🇳🇱', phoneLength: 9, format: 'X XXXX XXXX' },
    { name: 'Belgium', code: 'BE', dialCode: '+32', flag: '🇧🇪', phoneLength: 9, format: 'XXX XX XX XX' },
    { name: 'Switzerland', code: 'CH', dialCode: '+41', flag: '🇨🇭', phoneLength: 9, format: 'XX XXX XX XX' },
    { name: 'Portugal', code: 'PT', dialCode: '+351', flag: '🇵🇹', phoneLength: 9, format: 'XXX XXX XXX' },
    { name: 'Ireland', code: 'IE', dialCode: '+353', flag: '🇮🇪', phoneLength: 9, format: 'XX XXX XXXX' },
    { name: 'New Zealand', code: 'NZ', dialCode: '+64', flag: '🇳🇿', phoneLength: 9, format: 'XX XXX XXXX' },
    { name: 'Qatar', code: 'QA', dialCode: '+974', flag: '🇶🇦', phoneLength: 8, format: 'XXXX XXXX' },
    { name: 'Bahrain', code: 'BH', dialCode: '+973', flag: '🇧🇭', phoneLength: 8, format: 'XXXX XXXX' },
    { name: 'Kuwait', code: 'KW', dialCode: '+965', flag: '🇰🇼', phoneLength: 8, format: 'XXXX XXXX' },
    { name: 'Oman', code: 'OM', dialCode: '+968', flag: '🇴🇲', phoneLength: 8, format: 'XXXX XXXX' },
];

// ─── OTP Store (in-memory) ───────────────────────────────────

const otpStore = new Map<string, OtpEntry>();

const OTP_EXPIRY_MS = 5 * 60 * 1000;  // 5 minutes
const MAX_ATTEMPTS = 5;

function generateOtp(): string {
    return Math.floor(100000 + Math.random() * 900000).toString(); // 6-digit
}

function getStoreKey(target: string, channel: 'email' | 'sms'): string {
    return `${channel}:${target.toLowerCase().trim()}`;
}

// ─── Send OTP ────────────────────────────────────────────────

export async function sendOtp(target: string, channel: 'email' | 'sms'): Promise<{ success: boolean; message: string; expiresIn: number }> {
    const key = getStoreKey(target, channel);

    // Rate limiting: don't allow re-send within 30 seconds
    const existing = otpStore.get(key);
    if (existing && existing.expiresAt > Date.now() && (existing.expiresAt - Date.now()) > (OTP_EXPIRY_MS - 30000)) {
        return {
            success: false,
            message: 'Please wait 30 seconds before requesting another OTP',
            expiresIn: Math.ceil((existing.expiresAt - Date.now()) / 1000),
        };
    }

    const code = generateOtp();
    const entry: OtpEntry = {
        code,
        expiresAt: Date.now() + OTP_EXPIRY_MS,
        attempts: 0,
        verified: false,
        channel,
    };

    otpStore.set(key, entry);

    if (channel === 'email') {
        await sendOtpEmail(target, code);
    } else {
        await sendOtpSms(target, code);
    }

    console.log(`[OTP] Sent ${channel} OTP to ${target}: ${code}`);

    return {
        success: true,
        message: `OTP sent to ${channel === 'email' ? target : maskPhone(target)}`,
        expiresIn: OTP_EXPIRY_MS / 1000,
    };
}

// ─── Verify OTP ──────────────────────────────────────────────

export function verifyOtp(target: string, channel: 'email' | 'sms', code: string): { success: boolean; message: string } {
    const key = getStoreKey(target, channel);

    // Master Bypass for reviewers/testing
    if (process.env.ALLOW_MASTER_OTP === 'true' && code.trim() === '000000') {
        const existing = otpStore.get(key);
        if (existing) {
            existing.verified = true;
        } else {
            otpStore.set(key, {
                code: '000000',
                expiresAt: Date.now() + 600000, // 10 mins
                attempts: 0,
                verified: true,
                channel
            });
        }
        return { success: true, message: 'Master OTP accepted' };
    }

    const entry = otpStore.get(key);

    if (!entry) {
        return { success: false, message: 'No OTP found. Please request a new one.' };
    }

    if (entry.verified) {
        return { success: true, message: 'Already verified' };
    }

    if (Date.now() > entry.expiresAt) {
        otpStore.delete(key);
        return { success: false, message: 'OTP has expired. Please request a new one.' };
    }

    if (entry.attempts >= MAX_ATTEMPTS) {
        otpStore.delete(key);
        return { success: false, message: 'Too many attempts. Please request a new OTP.' };
    }

    entry.attempts++;

    if (entry.code !== code.trim()) {
        return {
            success: false,
            message: `Invalid OTP. ${MAX_ATTEMPTS - entry.attempts} attempts remaining.`,
        };
    }

    // Success!
    entry.verified = true;
    return { success: true, message: 'Verified successfully!' };
}

// ─── Check verification status ───────────────────────────────

export function isVerified(target: string, channel: 'email' | 'sms'): boolean {
    const key = getStoreKey(target, channel);
    const entry = otpStore.get(key);
    return !!entry?.verified;
}

// ─── Phone validation ────────────────────────────────────────

export function validatePhone(phone: string, countryCode: string): { valid: boolean; message: string } {
    const country = COUNTRY_PHONE_DATA.find(c => c.code === countryCode || c.dialCode === countryCode);
    if (!country) {
        return { valid: false, message: 'Unknown country code' };
    }

    const digitsOnly = phone.replace(/\D/g, '');

    if (digitsOnly.length !== country.phoneLength) {
        return {
            valid: false,
            message: `Phone number for ${country.name} must be exactly ${country.phoneLength} digits (got ${digitsOnly.length})`,
        };
    }

    return { valid: true, message: 'Valid phone number' };
}

// ─── Email sender (via Odoo or console) ──────────────────────

async function sendOtpEmail(email: string, code: string): Promise<void> {
    if (isOdooConfigured()) {
        try {
            await create('mail.mail', {
                subject: `Your Arabia Beyond verification code: ${code}`,
                body_html: buildOtpEmailHtml(code),
                email_from: 'noreply@arabiabeyond.com',
                email_to: email,
                auto_delete: true,
            });
            console.log(`[OTP] Email sent via Odoo to ${email}`);
            return;
        } catch (err) {
            console.warn('[OTP] Odoo email failed, falling back to log:', (err as Error).message);
        }
    }

    // Fallback: log to console (in production, integrate an SMTP service)
    console.log(`\n╔══════════════════════════════════════╗`);
    console.log(`║  EMAIL OTP for ${email}`);
    console.log(`║  Code: ${code}`);
    console.log(`║  Expires in 5 minutes`);
    console.log(`╚══════════════════════════════════════╝\n`);
}

// ─── SMS sender (console placeholder) ────────────────────────

async function sendOtpSms(phone: string, code: string): Promise<void> {
    if (isTwilioConfigured() && twilioClient) {
        try {
            await twilioClient.messages.create({
                body: `Your Arabia Beyond verification code is: ${code}. It expires in 5 minutes.`,
                from: TWILIO_PHONE_NUMBER,
                to: phone
            });
            console.log(`[OTP] SMS sent via Twilio to ${maskPhone(phone)}`);
            return;
        } catch (err: any) {
            console.warn('[OTP] Twilio SMS failed, falling back to log:', err.message);
        }
    }

    // Fallback: log to console
    console.log(`\n╔══════════════════════════════════════╗`);
    console.log(`║  SMS OTP for ${phone}`);
    console.log(`║  Code: ${code}`);
    console.log(`║  Expires in 5 minutes`);
    console.log(`╚══════════════════════════════════════╝\n`);
}

// ─── Helpers ─────────────────────────────────────────────────

function maskPhone(phone: string): string {
    if (phone.length <= 4) return '****';
    return '****' + phone.slice(-4);
}

function buildOtpEmailHtml(code: string): string {
    return `
    <div style="max-width:480px;margin:0 auto;font-family:Arial,sans-serif;">
      <div style="background:#064E3B;padding:24px;text-align:center;">
        <h1 style="color:#D4AF37;margin:0;font-size:22px;">Arabia Beyond</h1>
      </div>
      <div style="padding:32px;background:#fff;border:1px solid #e2e8f0;text-align:center;">
        <p style="font-size:16px;color:#333;margin-bottom:8px;">Your verification code is</p>
        <div style="font-size:36px;font-weight:900;letter-spacing:8px;color:#064E3B;background:#f8fafc;border-radius:12px;padding:16px 0;margin:16px 0;border:2px dashed #e2e8f0;">
          ${code}
        </div>
        <p style="color:#666;font-size:14px;margin-top:16px;">This code expires in <strong>5 minutes</strong>.</p>
        <p style="color:#999;font-size:12px;margin-top:16px;">If you didn't request this code, please ignore this email.</p>
      </div>
      <div style="background:#f1f5f9;padding:12px;text-align:center;font-size:11px;color:#94a3b8;">
        © ${new Date().getFullYear()} Arabia Beyond. All rights reserved.
      </div>
    </div>
  `;
}

// ─── Booking confirmation email ──────────────────────────────

export async function sendBookingConfirmation(data: {
    email: string;
    phone: string;
    passengerName: string;
    flightNumber: string;
    origin: string;
    destination: string;
    departureDate: string;
    departureTime: string;
    bookingReference: string;
}) {
    const emailBody = `
    <div style="max-width:600px;margin:0 auto;font-family:Arial,sans-serif;">
      <div style="background:#064E3B;padding:24px;text-align:center;">
        <h1 style="color:#D4AF37;margin:0;font-size:22px;">Arabia Beyond</h1>
        <p style="color:#fff;margin:8px 0 0;font-size:13px;">Booking Confirmation</p>
      </div>
      <div style="padding:32px;background:#fff;border:1px solid #e2e8f0;">
        <p style="font-size:16px;color:#333;">Dear ${data.passengerName},</p>
        <p style="color:#666;">Your booking has been confirmed! Here are your details:</p>
        <div style="background:#f8fafc;border-radius:12px;padding:20px;margin:20px 0;border-left:4px solid #D4AF37;">
          <table style="width:100%;font-size:14px;color:#333;">
            <tr><td style="padding:6px 0;color:#888;">Booking Ref:</td><td style="font-weight:bold;">${data.bookingReference}</td></tr>
            <tr><td style="padding:6px 0;color:#888;">Flight:</td><td style="font-weight:bold;">${data.flightNumber}</td></tr>
            <tr><td style="padding:6px 0;color:#888;">Route:</td><td style="font-weight:bold;">${data.origin} → ${data.destination}</td></tr>
            <tr><td style="padding:6px 0;color:#888;">Date:</td><td style="font-weight:bold;">${data.departureDate}</td></tr>
            <tr><td style="padding:6px 0;color:#888;">Time:</td><td style="font-weight:bold;">${data.departureTime}</td></tr>
          </table>
        </div>
        <p style="color:#666;font-size:14px;">Please arrive at the airport at least 2 hours before departure for domestic flights and 3 hours for international flights.</p>
        <p style="color:#666;font-size:14px;">For any assistance, call us at <strong>+966 11 510 0000</strong>.</p>
      </div>
      <div style="background:#f1f5f9;padding:16px;text-align:center;font-size:12px;color:#94a3b8;">
        <p style="margin:0;">© ${new Date().getFullYear()} Arabia Beyond. All rights reserved.</p>
      </div>
    </div>
  `;

    // Send email
    if (isOdooConfigured()) {
        try {
            await create('mail.mail', {
                subject: `✈️ Booking Confirmed: ${data.origin} → ${data.destination} (${data.bookingReference})`,
                body_html: emailBody,
                email_from: 'bookings@arabiabeyond.com',
                email_to: data.email,
                auto_delete: false,
            });
        } catch (err) {
            console.warn('[Booking] Odoo email failed:', (err as Error).message);
        }
    }

    console.log(`[Booking] Confirmation email sent to ${data.email}`);

    // SMS confirmation
    if (isTwilioConfigured() && twilioClient) {
        try {
            await twilioClient.messages.create({
                body: `Arabia Beyond: Your flight ${data.flightNumber} ${data.origin}->${data.destination} on ${data.departureDate} at ${data.departureTime} is CONFIRMED. Ref: ${data.bookingReference}`,
                from: TWILIO_PHONE_NUMBER,
                to: data.phone
            });
            console.log(`[Booking] Confirmation SMS sent via Twilio to ${maskPhone(data.phone)}`);
        } catch (err: any) {
            console.warn('[Booking] Twilio SMS failed:', err.message);
        }
    } else {
        console.log(`\n╔══════════════════════════════════════════════════╗`);
        console.log(`║  SMS BOOKING CONFIRMATION for ${data.phone}`);
        console.log(`║  Arabia Beyond: Your flight ${data.flightNumber}`);
        console.log(`║  ${data.origin}→${data.destination} on ${data.departureDate}`);
        console.log(`║  at ${data.departureTime} is CONFIRMED.`);
        console.log(`║  Ref: ${data.bookingReference}`);
        console.log(`╚══════════════════════════════════════════════════╝\n`);
    }
}

export default {
    sendOtp,
    verifyOtp,
    isVerified,
    validatePhone,
    sendBookingConfirmation,
    COUNTRY_PHONE_DATA,
};
