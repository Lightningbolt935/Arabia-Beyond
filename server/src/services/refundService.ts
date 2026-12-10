import fs from 'fs';
import path from 'path';
import { appendAuditLog } from './adminService';

const BOOKINGS_FILE = path.join(__dirname, '..', 'data', 'bookings.json');

interface RefundRequest {
  orderId: string;
  reason: string;
  amount: number;
  currency: string;
  initiatedBy: string;
  timestamp: string;
  status: 'pending' | 'approved' | 'rejected' | 'completed';
  refundId: string;
  processedAt?: string;
}

function readBookings(): Map<string, any> {
  try {
    if (!fs.existsSync(BOOKINGS_FILE)) return new Map();
    const raw = fs.readFileSync(BOOKINGS_FILE, 'utf-8');
    return new Map(Object.entries(JSON.parse(raw)));
  } catch { return new Map(); }
}

function writeBookings(bookings: Map<string, any>): void {
  const tmpFile = BOOKINGS_FILE + '.tmp';
  fs.writeFileSync(tmpFile, JSON.stringify(Object.fromEntries(bookings), null, 2), 'utf-8');
  fs.renameSync(tmpFile, BOOKINGS_FILE);
}

function genRefundId(): string {
  return `ref_${Date.now().toString(36)}_${Math.random().toString(36).substring(2, 8).toUpperCase()}`;
}

export function editPassengerName(orderId: string, newFirstName: string, newLastName: string, actor: string): { success: boolean; booking?: any; error?: string } {
  const bookings = readBookings();
  const booking = bookings.get(orderId);
  if (!booking) return { success: false, error: 'Booking not found' };
  if (booking.passenger) {
    if (Array.isArray(booking.passenger)) {
      booking.passenger[0].firstName = newFirstName;
      booking.passenger[0].lastName = newLastName;
    } else {
      booking.passenger.firstName = newFirstName;
      booking.passenger.lastName = newLastName;
    }
  }
  bookings.set(orderId, booking);
  writeBookings(bookings);
  appendAuditLog(actor, 'passenger_name_edit', orderId, `Passenger name changed to ${newFirstName} ${newLastName}`);
  return { success: true, booking };
}

export function cancelBooking(orderId: string, reason: string, actor: string): { success: boolean; error?: string } {
  const bookings = readBookings();
  const booking = bookings.get(orderId);
  if (!booking) return { success: false, error: 'Booking not found' };
  booking.status = 'cancelled';
  booking.cancelledAt = new Date().toISOString();
  booking.cancellationReason = reason;
  booking.cancelledBy = actor;
  bookings.set(orderId, booking);
  writeBookings(bookings);
  appendAuditLog(actor, 'booking_cancelled', orderId, `Booking cancelled: ${reason}`);
  return { success: true };
}

export function processRefund(
  orderId: string,
  amount: number,
  currency: string,
  reason: string,
  actor: string
): RefundRequest {
  const refund: RefundRequest = {
    orderId, reason, amount, currency,
    initiatedBy: actor,
    timestamp: new Date().toISOString(),
    status: 'pending',
    refundId: genRefundId(),
  };
  const refundsFile = path.join(__dirname, '..', 'data', 'refunds.json');
  let refunds: RefundRequest[] = [];
  try {
    if (fs.existsSync(refundsFile)) refunds = JSON.parse(fs.readFileSync(refundsFile, 'utf-8'));
  } catch { /* ignore */ }
  refunds.unshift(refund);
  fs.writeFileSync(refundsFile, JSON.stringify(refunds, null, 2), 'utf-8');
  appendAuditLog(actor, 'refund_initiated', orderId, `Refund ${refund.refundId}: ${currency}${amount} — ${reason}`);
  return refund;
}

export function getRefundRequests(): RefundRequest[] {
  const refundsFile = path.join(__dirname, '..', 'data', 'refunds.json');
  try {
    if (!fs.existsSync(refundsFile)) return [];
    return JSON.parse(fs.readFileSync(refundsFile, 'utf-8'));
  } catch { return []; }
}

export function updateRefundStatus(refundId: string, status: RefundRequest['status'], actor: string): RefundRequest | null {
  const refundsFile = path.join(__dirname, '..', 'data', 'refunds.json');
  try {
    if (!fs.existsSync(refundsFile)) return null;
    const refunds: RefundRequest[] = JSON.parse(fs.readFileSync(refundsFile, 'utf-8'));
    const idx = refunds.findIndex(r => r.refundId === refundId);
    if (idx === -1) return null;
    refunds[idx].status = status;
    if (status === 'completed' || status === 'rejected') refunds[idx].processedAt = new Date().toISOString();
    fs.writeFileSync(refundsFile, JSON.stringify(refunds, null, 2), 'utf-8');
    appendAuditLog(actor, 'refund_status_update', refundId, `Refund ${refundId} → ${status}`);
    return refunds[idx];
  } catch { return null; }
}
