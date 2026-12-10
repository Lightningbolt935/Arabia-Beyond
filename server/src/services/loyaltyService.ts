import odoo, { isOdooConfigured } from './odooService';

// ──────────────────────────────────────────────────────────────
// Loyalty Points Service
// ──────────────────────────────────────────────────────────────
// Calculates, stores, and manages loyalty points in Odoo.
// Points are stored in a custom model: x_loyalty_points

// ─── Types ───────────────────────────────────────────────────

export interface BookingData {
    email: string;
    passengerName?: string;
    totalAmount: number;         // in the booking currency (e.g. £326.90 → 326.90)
    currency?: string;           // default GBP
    cabinClass: 'economy' | 'premium_economy' | 'business' | 'first';
    isRoundTrip: boolean;
    isInternational: boolean;
    origin: string;              // IATA code
    destination: string;         // IATA code
    flightNumber?: string;
    bookingReference?: string;
}

export interface LoyaltyTier {
    name: 'Bronze' | 'Silver' | 'Gold' | 'Platinum';
    minPoints: number;
    maxPoints: number | null;
    multiplier: number;
    perks: string[];
    color: string;
    icon: string;
}

export interface PointsBalance {
    totalPoints: number;
    currentTier: LoyaltyTier;
    nextTier: LoyaltyTier | null;
    pointsToNextTier: number;
    lifetimeEarned: number;
    lifetimeRedeemed: number;
}

export interface PointsTransaction {
    id: number;
    date: string;
    type: 'earn' | 'redeem' | 'bonus' | 'adjustment';
    points: number;
    description: string;
    flightNumber?: string;
    bookingReference?: string;
}

// ─── Tier Definitions ────────────────────────────────────────

export const TIERS: LoyaltyTier[] = [
    {
        name: 'Bronze',
        minPoints: 0,
        maxPoints: 999,
        multiplier: 1.0,
        perks: ['Base earning rate', 'Flight status alerts', 'Member-only deals'],
        color: '#CD7F32',
        icon: '🥉',
    },
    {
        name: 'Silver',
        minPoints: 1000,
        maxPoints: 4999,
        multiplier: 1.25,
        perks: ['1.25x point multiplier', 'Priority customer support', 'Seat selection discount'],
        color: '#C0C0C0',
        icon: '🥈',
    },
    {
        name: 'Gold',
        minPoints: 5000,
        maxPoints: 14999,
        multiplier: 1.5,
        perks: ['1.5x point multiplier', 'Priority flight alerts', 'Free seat selection', 'Lounge access discount'],
        color: '#FFD700',
        icon: '🥇',
    },
    {
        name: 'Platinum',
        minPoints: 15000,
        maxPoints: null,
        multiplier: 2.0,
        perks: ['2x point multiplier', 'Free lounge access', 'Priority boarding', 'Complimentary upgrades', 'Dedicated support line'],
        color: '#E5E4E2',
        icon: '💎',
    },
];

// ─── Points Calculation ──────────────────────────────────────

const CABIN_MULTIPLIERS: Record<BookingData['cabinClass'], number> = {
    economy: 1,
    premium_economy: 1.5,
    business: 2,
    first: 3,
};

const BASE_POINTS = 100;
const POINTS_PER_UNIT = 2;          // 2 pts per £1 / $1 / €1
const ROUND_TRIP_BONUS = 50;
const INTERNATIONAL_BONUS = 75;

export function calculatePoints(booking: BookingData, currentTier?: LoyaltyTier): {
    basePoints: number;
    spendPoints: number;
    cabinBonus: string;
    cabinMultiplier: number;
    roundTripBonus: number;
    internationalBonus: number;
    tierMultiplier: number;
    totalPoints: number;
    breakdown: string[];
} {
    const cabinMultiplier = CABIN_MULTIPLIERS[booking.cabinClass] || 1;
    const tierMultiplier = currentTier?.multiplier || 1;

    const basePoints = BASE_POINTS;
    const spendPoints = Math.floor(booking.totalAmount * POINTS_PER_UNIT);
    const rawPoints = (basePoints + spendPoints) * cabinMultiplier;
    const roundTripBonus = booking.isRoundTrip ? ROUND_TRIP_BONUS : 0;
    const internationalBonus = booking.isInternational ? INTERNATIONAL_BONUS : 0;
    const subtotal = rawPoints + roundTripBonus + internationalBonus;
    const totalPoints = Math.floor(subtotal * tierMultiplier);

    const breakdown: string[] = [
        `Base points: ${basePoints}`,
        `Spend bonus (${booking.totalAmount} × ${POINTS_PER_UNIT}): ${spendPoints}`,
        `Cabin class (${booking.cabinClass}, ${cabinMultiplier}x): ×${cabinMultiplier}`,
    ];

    if (roundTripBonus > 0) breakdown.push(`Round-trip bonus: +${roundTripBonus}`);
    if (internationalBonus > 0) breakdown.push(`International bonus: +${internationalBonus}`);
    if (tierMultiplier > 1) breakdown.push(`Tier bonus (${currentTier?.name}, ${tierMultiplier}x): ×${tierMultiplier}`);
    breakdown.push(`Total: ${totalPoints} points`);

    return {
        basePoints,
        spendPoints,
        cabinBonus: booking.cabinClass,
        cabinMultiplier,
        roundTripBonus,
        internationalBonus,
        tierMultiplier,
        totalPoints,
        breakdown,
    };
}

// ─── Tier Helper ─────────────────────────────────────────────

export function getTierForPoints(points: number): LoyaltyTier {
    for (let i = TIERS.length - 1; i >= 0; i--) {
        if (points >= TIERS[i].minPoints) return TIERS[i];
    }
    return TIERS[0];
}

function getNextTier(currentTier: LoyaltyTier): LoyaltyTier | null {
    const idx = TIERS.findIndex(t => t.name === currentTier.name);
    return idx < TIERS.length - 1 ? TIERS[idx + 1] : null;
}

// ─── Odoo guard ──────────────────────────────────────────────

function assertOdoo() {
    if (!isOdooConfigured()) {
        throw new Error('Odoo is not configured. Add ODOO_URL, ODOO_DB, ODOO_USER, and ODOO_API_KEY to .env');
    }
}

// ─── Find or create partner ──────────────────────────────────

async function findOrCreatePartner(email: string, name?: string): Promise<number> {
    const existing = await odoo.searchRead('res.partner', [['email', '=', email]], ['id'], { limit: 1 });
    if (existing.length > 0) return existing[0].id;

    return odoo.create('res.partner', {
        name: name || email.split('@')[0],
        email,
        customer_rank: 1,
        comment: 'Created automatically by Arabia Beyond Loyalty Program',
    });
}

// ─── Earn Points ─────────────────────────────────────────────

export async function earnPoints(booking: BookingData) {
    assertOdoo();

    const partnerId = await findOrCreatePartner(booking.email, booking.passengerName);

    // Get current balance to determine tier
    const balance = await getBalanceInternal(partnerId);
    const currentTier = getTierForPoints(balance.totalPoints);

    // Calculate points with tier multiplier
    const calculation = calculatePoints(booking, currentTier);

    // Create the loyalty transaction in Odoo
    const txnId = await odoo.create('x_loyalty_points', {
        x_name: `Earned: ${booking.origin} → ${booking.destination}`,
        x_partner_id: partnerId,
        x_type: 'earn',
        x_points: calculation.totalPoints,
        x_description: `Flight ${booking.flightNumber || ''} ${booking.origin}→${booking.destination} (${booking.cabinClass})`,
        x_flight_number: booking.flightNumber || '',
        x_booking_reference: booking.bookingReference || '',
        x_amount: booking.totalAmount,
        x_currency: booking.currency || 'GBP',
    });

    // Re-read balance after earning
    const newBalance = await getBalanceInternal(partnerId);

    return {
        transactionId: txnId,
        pointsEarned: calculation.totalPoints,
        breakdown: calculation.breakdown,
        newBalance: newBalance.totalPoints,
        newTier: getTierForPoints(newBalance.totalPoints),
    };
}

// ─── Get Balance ─────────────────────────────────────────────

async function getBalanceInternal(partnerId: number): Promise<{ totalPoints: number; lifetimeEarned: number; lifetimeRedeemed: number }> {
    const txns = await odoo.searchRead(
        'x_loyalty_points',
        [['x_partner_id', '=', partnerId]],
        ['x_type', 'x_points'],
    );

    let lifetimeEarned = 0;
    let lifetimeRedeemed = 0;

    for (const txn of txns) {
        if (txn.x_type === 'earn' || txn.x_type === 'bonus') {
            lifetimeEarned += txn.x_points;
        } else if (txn.x_type === 'redeem') {
            lifetimeRedeemed += Math.abs(txn.x_points);
        }
    }

    return {
        totalPoints: lifetimeEarned - lifetimeRedeemed,
        lifetimeEarned,
        lifetimeRedeemed,
    };
}

export async function getBalance(email: string): Promise<PointsBalance> {
    assertOdoo();

    const partner = await odoo.searchRead('res.partner', [['email', '=', email]], ['id'], { limit: 1 });
    if (partner.length === 0) {
        const tier = TIERS[0];
        return {
            totalPoints: 0,
            currentTier: tier,
            nextTier: TIERS[1],
            pointsToNextTier: TIERS[1].minPoints,
            lifetimeEarned: 0,
            lifetimeRedeemed: 0,
        };
    }

    const balance = await getBalanceInternal(partner[0].id);
    const currentTier = getTierForPoints(balance.totalPoints);
    const nextTier = getNextTier(currentTier);

    return {
        totalPoints: balance.totalPoints,
        currentTier,
        nextTier,
        pointsToNextTier: nextTier ? nextTier.minPoints - balance.totalPoints : 0,
        lifetimeEarned: balance.lifetimeEarned,
        lifetimeRedeemed: balance.lifetimeRedeemed,
    };
}

// ─── Get History ─────────────────────────────────────────────

export async function getHistory(email: string): Promise<PointsTransaction[]> {
    assertOdoo();

    const partner = await odoo.searchRead('res.partner', [['email', '=', email]], ['id'], { limit: 1 });
    if (partner.length === 0) return [];

    const txns = await odoo.searchRead(
        'x_loyalty_points',
        [['x_partner_id', '=', partner[0].id]],
        ['x_type', 'x_points', 'x_description', 'x_flight_number', 'x_booking_reference', 'create_date'],
        { order: 'create_date desc', limit: 50 }
    );

    return txns.map((txn: any) => ({
        id: txn.id,
        date: txn.create_date,
        type: txn.x_type,
        points: txn.x_points,
        description: txn.x_description,
        flightNumber: txn.x_flight_number || undefined,
        bookingReference: txn.x_booking_reference || undefined,
    }));
}

// ─── Redeem Points ───────────────────────────────────────────

export async function redeemPoints(email: string, points: number, description: string) {
    assertOdoo();

    if (points <= 0) throw new Error('Points to redeem must be positive');

    const partner = await odoo.searchRead('res.partner', [['email', '=', email]], ['id'], { limit: 1 });
    if (partner.length === 0) throw new Error('No loyalty account found for this email');

    const balance = await getBalanceInternal(partner[0].id);
    if (balance.totalPoints < points) {
        throw new Error(`Insufficient points. Available: ${balance.totalPoints}, Requested: ${points}`);
    }

    const txnId = await odoo.create('x_loyalty_points', {
        x_name: `Redeemed: ${description}`,
        x_partner_id: partner[0].id,
        x_type: 'redeem',
        x_points: -points,
        x_description: description,
    });

    const newBalance = await getBalanceInternal(partner[0].id);

    return {
        transactionId: txnId,
        pointsRedeemed: points,
        remainingBalance: newBalance.totalPoints,
        currentTier: getTierForPoints(newBalance.totalPoints),
    };
}

export default {
    calculatePoints,
    getTierForPoints,
    TIERS,
    earnPoints,
    getBalance,
    getHistory,
    redeemPoints,
};
