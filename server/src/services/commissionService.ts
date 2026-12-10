// ──────────────────────────────────────────────────────────────
// Commission Service — Multi-Tiered Markup Engine
// ──────────────────────────────────────────────────────────────
//
// Applies a layered commission and markup structure:
//   1. Flat markup   — $10 base fee on every booking
//   2. Route markup  — configurable per origin→destination pair
//   3. Carrier markup — configurable per airline code
//   4. External API fee — dummy external fee tool
//
// All markups are transparently tracked so they can be shown
// on receipts/e-tickets as "Service Fee" line items.
//
// ─── CONFIG PERSISTENCE ────────────────────────────────────────
// Configuration is stored in commissionConfig.json and can be
// edited via the admin panel without code changes.
// ──────────────────────────────────────────────────────────────

import fs from 'fs';
import path from 'path';
import axios from 'axios';
import { appendAuditLog } from './adminService';

// ─── Constants ──────────────────────────────────────────────

const CONFIG_FILE = path.join(__dirname, '../data/commissionConfig.json');

// ─── Types ──────────────────────────────────────────────────

export interface RouteMarkup {
    origin: string;
    destination: string;
    markup: number;
}

export interface CarrierMarkup {
    carrier: string;
    markup: number;
}

export interface CommissionConfig {
    flatMarkup: number;
    routeMarkups: RouteMarkup[];
    carrierMarkups: CarrierMarkup[];
    externalApiEnabled: boolean;
}

export interface CommissionBreakdown {
    basePrice: number;
    currency: string;
    flatMarkup: number;
    routeMarkup: number;
    carrierMarkup: number;
    externalFee: number;
    totalMarkup: number;
    finalPrice: number;
}

// ─── Config read/write ──────────────────────────────────────

export function readCommissionConfig(): CommissionConfig {
    try {
        if (!fs.existsSync(CONFIG_FILE)) {
            // Return defaults if file doesn't exist
            return {
                flatMarkup: 10,
                routeMarkups: [],
                carrierMarkups: [],
                externalApiEnabled: true,
            };
        }
        const raw = fs.readFileSync(CONFIG_FILE, 'utf-8');
        return JSON.parse(raw);
    } catch (err) {
        console.error('[Commission] ❌ Failed to read config:', err);
        return {
            flatMarkup: 10,
            routeMarkups: [],
            carrierMarkups: [],
            externalApiEnabled: true,
        };
    }
}

export function writeCommissionConfig(config: CommissionConfig): void {
    try {
        fs.writeFileSync(CONFIG_FILE, JSON.stringify(config, null, 2), 'utf-8');
    } catch (err) {
        console.error('[Commission] ❌ Failed to write config:', err);
    }
}

// ─── External Dummy API Fee Tool ────────────────────────────
// Simulates a call to an external fee calculation service.
// Returns a small surcharge ($2-$5) based on route + carrier.
// In production, this would be an actual HTTP call to a partner API.

let cachedExternalFees = new Map<string, { fee: number; expiry: number }>();

export async function fetchExternalFee(
    origin: string,
    destination: string,
    carrier: string
): Promise<number> {
    const cacheKey = `${origin}-${destination}-${carrier}`;
    const cached = cachedExternalFees.get(cacheKey);
    if (cached && cached.expiry > Date.now()) {
        return cached.fee;
    }

    // Deterministic "random" fee based on route+carrier hash
    // This simulates an external API response without actual network calls
    const hash = (origin + destination + carrier)
        .split('')
        .reduce((acc, char) => acc + char.charCodeAt(0), 0);
    const fee = 2 + (hash % 4); // $2 to $5

    // Simulate API latency (10-50ms)
    await new Promise(resolve => setTimeout(resolve, 10 + (hash % 40)));

    // Cache for 5 minutes
    cachedExternalFees.set(cacheKey, {
        fee,
        expiry: Date.now() + 5 * 60 * 1000,
    });

    return fee;
}

// ─── Core: Apply commission to a single flight ──────────────
// This is the main function called by the search controller.

export async function applyCommission(flight: {
    price: number;
    currency: string;
    origin: string;
    destination: string;
    airlineCode: string;
}): Promise<CommissionBreakdown> {
    const config = readCommissionConfig();

    // 1. Flat markup
    const flatMarkup = config.flatMarkup || 0;

    // 2. Route-based markup (case-insensitive match)
    const routeEntry = config.routeMarkups.find(
        r =>
            r.origin.toUpperCase() === flight.origin.toUpperCase() &&
            r.destination.toUpperCase() === flight.destination.toUpperCase()
    );
    const routeMarkup = routeEntry?.markup || 0;

    // 3. Carrier-based markup (case-insensitive match)
    const carrierEntry = config.carrierMarkups.find(
        c => c.carrier.toUpperCase() === flight.airlineCode.toUpperCase()
    );
    const carrierMarkup = carrierEntry?.markup || 0;

    // 4. External API fee
    let externalFee = 0;
    if (config.externalApiEnabled) {
        try {
            externalFee = await fetchExternalFee(
                flight.origin,
                flight.destination,
                flight.airlineCode
            );
        } catch (err) {
            console.warn('[Commission] ⚠️ External fee API failed (non-fatal):', err);
            externalFee = 0;
        }
    }

    const totalMarkup = flatMarkup + routeMarkup + carrierMarkup + externalFee;
    const finalPrice = Math.round((flight.price + totalMarkup) * 100) / 100;

    return {
        basePrice: flight.price,
        currency: flight.currency,
        flatMarkup,
        routeMarkup,
        carrierMarkup,
        externalFee,
        totalMarkup,
        finalPrice,
    };
}

// ─── Batch apply to flight array ────────────────────────────
// Used by the search controller to apply commission to all results.

export async function applyCommissionToFlights(flights: any[]): Promise<any[]> {
    const results = await Promise.all(
        flights.map(async (flight) => {
            try {
                const breakdown = await applyCommission({
                    price: flight.price,
                    currency: flight.currency || 'GBP',
                    origin: flight.origin || '',
                    destination: flight.destination || '',
                    airlineCode: flight.airlineCode || '',
                });

                return {
                    ...flight,
                    // Override the displayed price with the marked-up price
                    price: breakdown.finalPrice,
                    // Attach breakdown metadata (for receipts/admin)
                    commissionBreakdown: {
                        basePrice: breakdown.basePrice,
                        flatMarkup: breakdown.flatMarkup,
                        routeMarkup: breakdown.routeMarkup,
                        carrierMarkup: breakdown.carrierMarkup,
                        externalFee: breakdown.externalFee,
                        totalMarkup: breakdown.totalMarkup,
                        serviceFee: breakdown.totalMarkup, // Alias for display
                    },
                };
            } catch (err) {
                // Non-fatal: if commission fails, return flight with original price
                console.warn('[Commission] ⚠️ Failed to apply markup to flight:', err);
                return flight;
            }
        })
    );

    return results;
}

// ─── Admin: Update config ───────────────────────────────────

export function updateCommissionConfig(
    updates: Partial<CommissionConfig>,
    actor: string
): CommissionConfig {
    const current = readCommissionConfig();
    const updated: CommissionConfig = {
        flatMarkup: updates.flatMarkup ?? current.flatMarkup,
        routeMarkups: updates.routeMarkups ?? current.routeMarkups,
        carrierMarkups: updates.carrierMarkups ?? current.carrierMarkups,
        externalApiEnabled: updates.externalApiEnabled ?? current.externalApiEnabled,
    };
    writeCommissionConfig(updated);

    // Clear the external fee cache when config changes
    cachedExternalFees.clear();

    appendAuditLog(
        actor,
        'commission_config_updated',
        'commission',
        `Commission config updated. Flat: $${updated.flatMarkup}, Routes: ${updated.routeMarkups.length}, Carriers: ${updated.carrierMarkups.length}`
    );

    return updated;
}
