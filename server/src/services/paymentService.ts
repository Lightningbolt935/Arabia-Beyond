import axios from 'axios';
import axiosClient from '../utils/axiosClient';
import fs from 'fs';
import path from 'path';
import { AmadeusSession } from './amadeusSoap.service';
import { enqueueBooking } from './ticketQueueService';

export interface PaypalOrderInput {
    amount: string;
    currency: string;
    description?: string;
    returnUrl: string;
    cancelUrl: string;
    bookingData?: any;
}

// ─── Persistence Layer ─────────────────────────────────────────
import { dbGetBooking, dbInsertBooking } from './bookingsDatabase';

export function getBookingByOrderId(orderId: string): any | undefined {
    return dbGetBooking(orderId);
}

// ──────────────────────────────────────────────────────────────
// Configuration helpers
// ──────────────────────────────────────────────────────────────

export function isPaypalConfigured(): boolean {
    return !!(process.env.PAYPAL_CLIENT_ID && process.env.PAYPAL_CLIENT_SECRET);
}

export function isKlarnaConfigured(): boolean {
    return !!(process.env.KLARNA_USERNAME && process.env.KLARNA_PASSWORD);
}

// ──────────────────────────────────────────────────────────────
// PayPal helpers
// ──────────────────────────────────────────────────────────────

function getPaypalBaseUrl(): string {
    return process.env.PAYPAL_MODE === 'live'
        ? 'https://api-m.paypal.com'
        : 'https://api-m.sandbox.paypal.com';
}

let cachedPaypalToken: string | null = null;
let paypalTokenExpiry: number = 0; // ms timestamp

async function getPaypalAccessToken(): Promise<string> {
    console.log('[PayPal Auth] Attempting to get access token...');
    const clientId = process.env.PAYPAL_CLIENT_ID!;
    const clientSecret = process.env.PAYPAL_CLIENT_SECRET!;
    const base = getPaypalBaseUrl();

    // Use cached token if it's still valid (with a 5-minute buffer)
    if (cachedPaypalToken && Date.now() < paypalTokenExpiry - 300000) {
        return cachedPaypalToken;
    }

    const response = await axiosClient.post(
        `${base}/v1/oauth2/token`,
        'grant_type=client_credentials',
        {
            auth: { username: clientId, password: clientSecret },
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        }
    ).catch(err => {
        console.error('[PayPal Auth] Token fetch FAILED:', err.message);
        throw err;
    });
    
    console.log('[PayPal Auth] Successfully fetched fresh access token');

    cachedPaypalToken = response.data.access_token;
    // PayPal returns expires_in in seconds. Default is 32400 (9 hours).
    const expiresInMs = (response.data.expires_in || 32400) * 1000;
    paypalTokenExpiry = Date.now() + expiresInMs;

    return cachedPaypalToken!;
}

export async function createPaypalOrder(input: PaypalOrderInput) {
    const token = await getPaypalAccessToken();
    const base = getPaypalBaseUrl();

    const body = {
        intent: 'CAPTURE',
        purchase_units: [
            {
                amount: {
                    currency_code: input.currency,
                    value: input.amount,
                },
                description: input.description,
            },
        ],
        application_context: {
            return_url: input.returnUrl,
            cancel_url: input.cancelUrl,
            brand_name: 'Arabia Beyond',
            landing_page: 'LOGIN',
            shipping_preference: 'NO_SHIPPING',
            user_action: 'PAY_NOW',
        },
    };

    console.log('[PayPal] 📦 Creating Order:', JSON.stringify(body, null, 2));

    const response = await axiosClient.post(`${base}/v2/checkout/orders`, body, {
        headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json',
            'PayPal-Request-Id': `create-${Date.now()}`
        },
    }).catch(err => {
        console.error('[PayPal] ❌ Order Creation failed:', err.response?.data || err.message);
        throw err;
    });

    const orderId = response.data.id;
    console.log('[PayPal] ✅ Order Created:', orderId);

    // 🧠 Persist the booking data on the server
    if (input.bookingData) {
        console.log(`[Server] 💾 Persisting booking data for order: ${orderId}`);
        dbInsertBooking(orderId, input.bookingData);
    }

    const approvalLink = response.data.links?.find(
        (l: any) => l.rel === 'approve'
    );

    return {
        orderId: response.data.id,
        approvalUrl: approvalLink?.href || null,
        status: response.data.status,
    };
}

export async function capturePaypalOrder(orderId: string, payerId?: string) {
    const token = await getPaypalAccessToken();
    const base = getPaypalBaseUrl();

    // 🛡️ NO-BLUFF: Enterprise Polling Resilience
    let orderStatus = '';
    let retries = 0;
    const maxRetries = 5;

    while (retries < maxRetries) {
        try {
            console.log(`[PayPal] 🔍 Polling order ${orderId} status (Attempt ${retries + 1}/${maxRetries})...`);
            const statusCheck = await axiosClient.get(`${base}/v2/checkout/orders/${orderId}`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            orderStatus = statusCheck.data.status;
            
            if (orderStatus === 'COMPLETED') {
                const capture = statusCheck.data.purchase_units?.[0]?.payments?.captures?.[0];
                console.log(`[PayPal-Recovery] 🔄 Recovery path detected COMPLETED status. Returning PNR: 'PENDING'`);
                return {
                    orderId: statusCheck.data.id,
                    status: statusCheck.data.status,
                    payer: statusCheck.data.payer,
                    captureId: capture?.id,
                    pnr: 'PENDING', // 🛡️ NO-BLUFF: Never return null PNR
                    odooId: null
                };
            }

            if (orderStatus === 'APPROVED') {
                console.log(`[PayPal] ✅ Order ${orderId} is APPROVED. Proceeding to capture.`);
                break;
            }
            
            console.warn(`[PayPal] ⏳ Order ${orderId} is ${orderStatus}. Waiting 2s...`);
            await new Promise(r => setTimeout(r, 2000));
            retries++;
        } catch (e) {
            console.warn('[PayPal] ⚠️ Status check failed, waiting to retry...');
            await new Promise(r => setTimeout(r, 2000));
            retries++;
        }
    }

    if (orderStatus !== 'APPROVED' && orderStatus !== 'COMPLETED') {
        const err: any = new Error(`Order ${orderId} is not approved yet (Status: ${orderStatus}). Please complete payment on PayPal.`);
        err.response = { status: 422, data: { name: 'UNPROCESSABLE_ENTITY', details: [{ issue: 'ORDER_NOT_APPROVED' }] } };
        throw err;
    }

    try {
        console.log(`[PayPal] 🚀 Attempting capture for order: ${orderId}`);
        const response = await axiosClient.post(
            `${base}/v2/checkout/orders/${orderId}/capture`,
            {},
            {
                headers: {
                    Authorization: `Bearer ${token}`,
                    'Content-Type': 'application/json',
                    'PayPal-Request-Id': orderId
                },
                'axios-retry': { retries: 0 }
            }
        ).catch(err => {
            console.error('[PayPal] ❌ Capture request failed:', {
                status: err.response?.status,
                data: err.response?.data,
                debug_id: err.response?.headers?.['paypal-debug-id']
            });
            if (err.response?.status === 401) {
                console.warn('[PayPal] 🔄 Auth failure, clearing token cache...');
                cachedPaypalToken = null;
            }
            throw err;
        });
        console.timeEnd(`PayPal-Capture-${orderId}`);
        console.log(`[PayPal] ✅ Capture successful for order: ${orderId}`);

        // ── 96-Hour Deferred Fulfilment Queue ──────────────────────────────
        // Instead of issuing a PNR immediately, we enqueue the booking.
        // The queue scheduler will issue the real PNR after 96 hours,
        // or sooner if the flight departs within that window.
        let queueId: string | null = null;
        try {
            const bookingData = dbGetBooking(orderId);
            if (bookingData) {
                const queueEntry = await enqueueBooking(orderId, bookingData);
                queueId = queueEntry.queueId;
                // Update the bookings store to mark as queued
                bookingData.pnr = 'QUEUED';
                bookingData.queueId = queueId;
                bookingData.queuedAt = new Date().toISOString();
                bookingData.scheduledIssuanceAt = queueEntry.scheduledIssuanceAt;
                dbInsertBooking(orderId, bookingData);
                console.log(`[TicketQueue] 📋 Booking ${orderId} queued as ${queueId}. Scheduled: ${queueEntry.scheduledIssuanceAt}`);
            }
        } catch (queueErr) {
            console.error('[TicketQueue] ❌ Enqueue failed (non-fatal):', queueErr);
        }

        const storedBooking = dbGetBooking(orderId);
        console.log(`[PayPal-Capture] ✅ Capture success. Booking queued for deferred ticket issuance.`);
        return {
            orderId: response.data.id,
            status: response.data.status,
            payer: response.data.payer,
            pnr: 'QUEUED',
            odooId: null,
            captureId: response.data.purchase_units?.[0]?.payments?.captures?.[0]?.id || null,
            queueId,
            scheduledIssuanceAt: storedBooking?.scheduledIssuanceAt || null,
        };
    } catch (err: any) {
        console.timeEnd(`PayPal-Capture-${orderId}`);
        const paypalError = err.response?.data;
        // ... (rest of the catch block)
        const details = paypalError?.details || [];
        const isAlreadyCaptured = details.some((d: any) => d.issue === 'ORDER_ALREADY_CAPTURED');
        
        // Handle 422 Unprocessable Entity or explicit "already captured" issue
        if (err.response?.status === 422 || isAlreadyCaptured) {
            try {
                // Fetch order details to see if it's already COMPLETED
                const getOrder = await axiosClient.get(`${base}/v2/checkout/orders/${orderId}`, {
                    headers: { Authorization: `Bearer ${token}` }
                });
                // 🛡️ NO-BLUFF: Only treat as success if status is strictly 'COMPLETED'.
                // 'APPROVED' means money hasn't moved yet, so we must not report success.
                if (getOrder.data.status === 'COMPLETED') {
                    const capture = getOrder.data.purchase_units?.[0]?.payments?.captures?.[0];
                    if (capture) {
                        return {
                            orderId: getOrder.data.id,
                            status: getOrder.data.status,
                            payer: getOrder.data.payer,
                            captureId: capture.id,
                            pnr: 'PENDING',
                            odooId: null
                        };
                    }
                }
            } catch (fetchErr) {
                console.error('Failed to fetch PayPal order status after capture error:', fetchErr);
            }
        }

        // Attach PayPal's specific error message if available
        if (paypalError) {
            err.message = `${err.message} - PayPal Error: ${paypalError.name || 'Unknown'} (${paypalError.message || 'No message'})`;
            if (details.length > 0) {
                err.message += ` Details: ${JSON.stringify(details)}`;
            }
        }
        
        throw err;
    }
}

// ──────────────────────────────────────────────────────────────
// Klarna helpers
// ──────────────────────────────────────────────────────────────

function getKlarnaAuth() {
    return {
        username: process.env.KLARNA_USERNAME!,
        password: process.env.KLARNA_PASSWORD!,
    };
}

function getKlarnaBaseUrl(): string {
    return process.env.KLARNA_API_URL || 'https://api.playground.klarna.com';
}

export interface KlarnaSessionInput {
    locale: string;            // e.g. "en-GB"
    purchaseCountry: string;   // e.g. "GB"
    purchaseCurrency: string;  // e.g. "GBP"
    orderAmount: number;       // in minor units (pence), e.g. 32690 for £326.90
    orderLines: Array<{
        name: string;
        quantity: number;
        unitPrice: number;     // minor units
        totalAmount: number;   // minor units
    }>;
}

export async function createKlarnaSession(input: KlarnaSessionInput) {
    const base = getKlarnaBaseUrl();

    const body = {
        purchase_country: input.purchaseCountry,
        purchase_currency: input.purchaseCurrency,
        locale: input.locale,
        order_amount: input.orderAmount,
        order_tax_amount: 0,
        order_lines: input.orderLines.map((line) => ({
            type: 'physical',
            name: line.name,
            quantity: line.quantity,
            unit_price: line.unitPrice,
            total_amount: line.totalAmount,
            tax_rate: 0,
            total_tax_amount: 0,
        })),
    };

    const response = await axiosClient.post(
        `${base}/payments/v1/sessions`,
        body,
        { auth: getKlarnaAuth(), headers: { 'Content-Type': 'application/json' } }
    );

    return {
        sessionId: response.data.session_id,
        clientToken: response.data.client_token,
        paymentMethodCategories: response.data.payment_method_categories,
    };
}

export interface KlarnaOrderInput {
    authorizationToken: string;
    purchaseCountry: string;
    purchaseCurrency: string;
    locale: string;
    orderAmount: number;
    orderLines: Array<{
        name: string;
        quantity: number;
        unitPrice: number;
        totalAmount: number;
    }>;
}

export async function createKlarnaOrder(input: KlarnaOrderInput) {
    const base = getKlarnaBaseUrl();

    const body = {
        purchase_country: input.purchaseCountry,
        purchase_currency: input.purchaseCurrency,
        locale: input.locale,
        order_amount: input.orderAmount,
        order_tax_amount: 0,
        order_lines: input.orderLines.map((line) => ({
            type: 'physical',
            name: line.name,
            quantity: line.quantity,
            unit_price: line.unitPrice,
            total_amount: line.totalAmount,
            tax_rate: 0,
            total_tax_amount: 0,
        })),
    };

    const response = await axiosClient.post(
        `${base}/payments/v1/authorizations/${input.authorizationToken}/order`,
        body,
        { auth: getKlarnaAuth(), headers: { 'Content-Type': 'application/json' } }
    );

    return {
        orderId: response.data.order_id,
        redirectUrl: response.data.redirect_url,
        fraudStatus: response.data.fraud_status,
    };
}
