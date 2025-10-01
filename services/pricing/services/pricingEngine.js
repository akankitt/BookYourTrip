// This file contains the pure business logic for calculating dynamic prices.
// It is completely decoupled from Express and MongoDB.

// --- HARDCODED PRICING RULES ---

// Urgency Rules: Price increases closer to departure.
// The rules are sorted by hours, from smallest to largest.
const URGENCY_RULES = [
    { hoursBefore: 24, multiplier: 1.50 }, // Within 1 day: 50% surcharge
    { hoursBefore: 72, multiplier: 1.20 }, // Within 3 days: 20% surcharge
    { hoursBefore: 168, multiplier: 1.10 }, // Within 1 week: 10% surcharge
];

// Demand Rules: Price increases as the coach fills up.
// The rules are sorted by occupancy, from largest to smallest.
const DEMAND_RULES = [
    { occupancyThreshold: 0.90, multiplier: 1.80 }, // > 90% full: 80% surcharge
    { occupancyThreshold: 0.75, multiplier: 1.40 }, // > 75% full: 40% surcharge
    { occupancyThreshold: 0.50, multiplier: 1.15 }, // > 50% full: 15% surcharge
];

// Day of Week Rules: Surcharges for high-demand days.
// 0 = Sunday, 1 = Monday, ..., 6 = Saturday
const DAY_OF_WEEK_RULES = {
    5: 1.15, // Friday: 15% surcharge
    6: 1.20, // Saturday: 20% surcharge
    0: 1.15, // Sunday: 15% surcharge
};

/**
 * Calculates the final dynamic price based on a set of rules.
 * @param {object} params - The input parameters.
 * @param {number} params.basePrice - The initial sum of leg prices.
 * @param {number} params.seatsLeft - The minimum seats available on the journey.
 * @param {number} params.totalSeats - The total seats in the coach.
 * @param {Date} params.departureDateTime - The exact date and time of departure.
 * @returns {object} An object containing the finalPrice and a breakdown of surcharges.
 */
const calculateDynamicPrice = ({ basePrice, seatsLeft, totalSeats, departureDateTime }) => {
    let currentPrice = basePrice;
    const breakdown = {
        basePrice,
        urgencySurcharge: 0,
        demandSurcharge: 0,
        dayOfWeekSurcharge: 0,
    };

    // 1. Apply Urgency Multiplier
    const hoursBeforeDeparture = (departureDateTime.getTime() - new Date().getTime()) / (1000 * 60 * 60);
    if (hoursBeforeDeparture > 0) {
        const urgencyRule = URGENCY_RULES.find(rule => hoursBeforeDeparture <= rule.hoursBefore);
        if (urgencyRule) {
            const surcharge = basePrice * (urgencyRule.multiplier - 1); // Surcharge is based on the base price
            breakdown.urgencySurcharge = surcharge;
            currentPrice += surcharge;
        }
    }

    // 2. Apply Demand Multiplier
    if (totalSeats > 0) {
        const occupancy = 1 - (seatsLeft / totalSeats);
        const demandRule = DEMAND_RULES.find(rule => occupancy >= rule.occupancyThreshold);
        if (demandRule) {
            const surcharge = basePrice * (demandRule.multiplier - 1); // Surcharge is based on the base price
            breakdown.demandSurcharge = surcharge;
            currentPrice += surcharge;
        }
    }

    // 3. Apply Day-of-Week Multiplier
    const dayOfWeek = departureDateTime.getUTCDay();
    const dayMultiplier = DAY_OF_WEEK_RULES[dayOfWeek];
    if (dayMultiplier) {
        const surcharge = basePrice * (dayMultiplier - 1); // Surcharge is based on the base price
        breakdown.dayOfWeekSurcharge = surcharge;
        currentPrice += surcharge;
    }

    // Round all values to 2 decimal places for currency
    for (const key in breakdown) {
        breakdown[key] = Math.round(breakdown[key] * 100) / 100;
    }

    return {
        finalPrice: Math.round(currentPrice * 100) / 100,
        breakdown,
    };
};

module.exports = { calculateDynamicPrice };