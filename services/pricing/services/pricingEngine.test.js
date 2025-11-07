const { calculateDynamicPrice } = require('./pricingEngine');

describe('calculateDynamicPrice', () => {
    
    // --- Test Setup ---
    const BASE_PRICE = 100;
    const TOTAL_SEATS = 100;

    // We will set a fixed "current date" for all tests to make urgency calculations predictable.
    // Let's pretend "now" is Monday, 2025-11-10 at 10:00:00 UTC
    const MOCK_NOW = new Date('2025-11-10T10:00:00.000Z');

    beforeEach(() => {
        // Use fake timers and set the system time to our MOCK_NOW
        jest.useFakeTimers().setSystemTime(MOCK_NOW);
    });

    afterEach(() => {
        // Restore real timers after each test
        jest.useRealTimers();
    });

    // --- Test Cases ---

    it('should return the basePrice if no rules apply', () => {
        // Departure: 2 weeks from now (a Monday)
        const departureTime = new Date('2025-11-24T10:00:00.000Z');
        // Occupancy: 20% (80 seats left)
        const seatsLeft = 80;

        const { finalPrice, breakdown } = calculateDynamicPrice({
            basePrice: BASE_PRICE,
            seatsLeft: seatsLeft,
            totalSeats: TOTAL_SEATS,
            departureDateTime: departureTime,
        });

        // No surcharges should apply
        expect(finalPrice).toBe(100);
        expect(breakdown.basePrice).toBe(100);
        expect(breakdown.urgencySurcharge).toBe(0);
        expect(breakdown.demandSurcharge).toBe(0);
        expect(breakdown.dayOfWeekSurcharge).toBe(0);
    });

    // --- 1. Urgency Rule Tests ---

    it('should apply 50% urgency surcharge (within 24 hours)', () => {
        // Departure: 10 hours from now (same day)
        const departureTime = new Date('2025-11-10T20:00:00.000Z');
        
        const { finalPrice, breakdown } = calculateDynamicPrice({
            basePrice: BASE_PRICE, seatsLeft: 80, totalSeats: TOTAL_SEATS, departureDateTime: departureTime,
        });

        // 100 (base) + 50 (urgency) = 150
        expect(finalPrice).toBe(150);
        expect(breakdown.urgencySurcharge).toBe(50);
    });

    it('should apply 20% urgency surcharge (within 72 hours)', () => {
        // Departure: 2 days from now
        const departureTime = new Date('2025-11-12T10:00:00.000Z');
        
        const { finalPrice, breakdown } = calculateDynamicPrice({
            basePrice: BASE_PRICE, seatsLeft: 80, totalSeats: TOTAL_SEATS, departureDateTime: departureTime,
        });

        // 100 (base) + 20 (urgency) = 120
        expect(finalPrice).toBe(120);
        expect(breakdown.urgencySurcharge).toBe(20);
    });

    // --- 2. Demand Rule Tests ---

    it('should apply 80% demand surcharge (> 90% full)', () => {
        // Departure: Far in the future (no urgency)
        const departureTime = new Date('2025-12-01T10:00:00.000Z');
        // Occupancy: 91% (9 seats left)
        const seatsLeft = 9;

        const { finalPrice, breakdown } = calculateDynamicPrice({
            basePrice: BASE_PRICE, seatsLeft: seatsLeft, totalSeats: TOTAL_SEATS, departureDateTime: departureTime,
        });

        // 100 (base) + 80 (demand) = 180
        expect(finalPrice).toBe(180);
        expect(breakdown.demandSurcharge).toBe(80);
    });

    it('should apply 15% demand surcharge (> 50% full)', () => {
        // Departure: Far in the future (no urgency)
        const departureTime = new Date('2025-12-01T10:00:00.000Z');
        // Occupancy: 60% (40 seats left)
        const seatsLeft = 40;

        const { finalPrice, breakdown } = calculateDynamicPrice({
            basePrice: BASE_PRICE, seatsLeft: seatsLeft, totalSeats: TOTAL_SEATS, departureDateTime: departureTime,
        });

        // 100 (base) + 15 (demand) = 115
        expect(finalPrice).toBe(115);
        expect(breakdown.demandSurcharge).toBe(15);
    });

    // --- 3. Day-of-Week Rule Tests ---

    it('should apply 20% day-of-week surcharge (Saturday)', () => {
        // Departure: This coming Saturday (far enough to avoid urgency rule)
        const departureTime = new Date('2025-11-22T10:00:00.000Z');
        
        const { finalPrice, breakdown } = calculateDynamicPrice({
            basePrice: BASE_PRICE, seatsLeft: 80, totalSeats: TOTAL_SEATS, departureDateTime: departureTime,
        });

        // 100 (base) + 20 (day) = 120
        expect(finalPrice).toBe(120);
        expect(breakdown.dayOfWeekSurcharge).toBe(20);
    });

    // --- 4. Combination Test (All Rules) ---

    it('should stack all surcharges correctly', () => {
        // Setup:
        // "Now" is Monday 10:00.
        // Let's change "now" to Friday @ 10:00 to test all rules.
        const MOCK_FRIDAY_NOW = new Date('2025-11-14T10:00:00.000Z');
        jest.useFakeTimers().setSystemTime(MOCK_FRIDAY_NOW);

        // Departure: Same Friday @ 18:00 (8 hours away)
        const departureTime = new Date('2025-11-14T18:00:00.000Z');
        // Occupancy: 95% (5 seats left)
        const seatsLeft = 5;

        const { finalPrice, breakdown } = calculateDynamicPrice({
            basePrice: BASE_PRICE,
            seatsLeft: seatsLeft,
            totalSeats: TOTAL_SEATS,
            departureDateTime: departureTime,
        });

        // Surcharges should be:
        // Urgency (8h <= 24h rule): 100 * (1.50 - 1) = 50
        // Demand (95% >= 90% rule): 100 * (1.80 - 1) = 80
        // Day (Friday):             100 * (1.15 - 1) = 15
        // Total = 100 + 50 + 80 + 15 = 245

        expect(finalPrice).toBe(245);
        expect(breakdown.basePrice).toBe(100);
        expect(breakdown.urgencySurcharge).toBe(50);
        expect(breakdown.demandSurcharge).toBe(80);
        expect(breakdown.dayOfWeekSurcharge).toBe(15);
    });

    // --- 5. Edge Case Test ---

    it('should not apply demand surcharge if totalSeats is 0', () => {
        // Departure: Far in the future
        const departureTime = new Date('2025-12-01T10:00:00.000Z');
        
        const { finalPrice, breakdown } = calculateDynamicPrice({
            basePrice: BASE_PRICE,
            seatsLeft: 0,
            totalSeats: 0, // No seats
            departureDateTime: departureTime,
        });

        // Price should just be base price
        expect(finalPrice).toBe(BASE_PRICE);
        expect(breakdown.demandSurcharge).toBe(0);
    });
});