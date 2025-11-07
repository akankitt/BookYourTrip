// __tests__/searchController.test.js

const httpMocks = require('node-mocks-http');
const axios = require('axios');
const Train = require('../models/trainModel');
const Schedule = require('../models/scheduleModel');
const { findJourneys, getDynamicPrice } = require('../controllers/searchController');

// --- 1. MOCK MODELS and LIBRARIES ---
jest.mock('../models/trainModel');
jest.mock('../models/scheduleModel');
jest.mock('axios');

// --- 2. DEFINE MOCK DATA ---
const mockTrainId = '60d5ec49f72d4b001f8e8b1d';
const mockScheduleId = '60d5ec49f72d4b001f8e8b1c';

// A reusable mock train for testing
const mockTrain = {
    _id: mockTrainId,
    number: '12345',
    name: 'Test Express',
    stops: [
        { index: 0, code: 'SRC', departureTime: '10:00', dayOffset: 0 },
        { index: 1, code: 'MID', arrivalTime: '12:00', departureTime: '12:05', dayOffset: 0 },
        { index: 2, code: 'DST', arrivalTime: '14:00', dayOffset: 0 },
    ],
    coaches: [
        { coachId: 'S1', type: 'Sleeper', totalSeats: 72 },
        { coachId: 'A1', type: 'AC Tier 2', totalSeats: 48 },
        { coachId: 'B1', type: 'AC Tier 3', totalSeats: 64 },
    ],
};

// A reusable mock schedule corresponding to the train
const mockSchedule = {
    _id: mockScheduleId,
    trainId: mockTrainId,
    date: new Date('2025-11-20T00:00:00.000Z'),
    status: 'active',
    legs: [
        // Leg SRC -> MID
        {
            startStationIndex: 0,
            endStationIndex: 1,
            detailsByCoach: [
                { coachId: 'S1', price: 100, seatsLeft: 10 },
                { coachId: 'A1', price: 200, seatsLeft: 5 },
                { coachId: 'B1', price: 150, seatsLeft: 0 }, // No seats in B1
            ],
        },
        // Leg MID -> DST
        {
            startStationIndex: 1,
            endStationIndex: 2,
            detailsByCoach: [
                { coachId: 'S1', price: 120, seatsLeft: 8 }, // Min seats for S1 is 8
                { coachId: 'A1', price: 220, seatsLeft: 6 },
                { coachId: 'B1', price: 170, seatsLeft: 2 },
            ],
        },
    ],
};

// --- 3. RUN TESTS ---
describe('Search Controller', () => {
    let req, res;

    beforeEach(() => {
        jest.resetAllMocks();
        req = httpMocks.createRequest();
        res = httpMocks.createResponse();

        // Setup default chainable mocks for Mongoose
        const chainable = (returnValue) => ({
            lean: jest.fn().mockResolvedValue(returnValue),
        });

        Train.find.mockReturnValue(chainable([]));
        Schedule.find.mockReturnValue(chainable([]));
    });

    // --- findJourneys Tests ---
    describe('findJourneys', () => {
        beforeEach(() => {
            req.query = {
                from: 'SRC',
                to: 'DST',
                date: '2025-11-20',
            };
        });

        it('should return 400 if required parameters are missing', async () => {
            req.query = { from: 'SRC', to: 'DST' }; // Missing date
            await findJourneys(req, res);
            expect(res.statusCode).toBe(400);
            expect(res._getJSONData().error).toContain('Missing required parameters');
        });

        it('should return a valid journey when a train and schedule are found', async () => {
            Train.find.mockReturnValue({ lean: jest.fn().mockResolvedValue([mockTrain]) });
            Schedule.find.mockReturnValue({ lean: jest.fn().mockResolvedValue([mockSchedule]) });
            
            await findJourneys(req, res);
            
            expect(res.statusCode).toBe(200);
            const data = res._getJSONData();
            const results = data.resultsByDate['2025-11-20'];

            expect(results).toHaveLength(1);
            expect(results[0].trainNumber).toBe('12345');
            expect(results[0].journeyDurationFormatted).toBe('4h 0m');
            
            // Check coach calculations
            const sleeperCoach = results[0].coaches.find(c => c.coachId === 'S1');
            const acCoach = results[0].coaches.find(c => c.coachId === 'A1');
            const unavailableCoach = results[0].coaches.find(c => c.coachId === 'B1');

            expect(sleeperCoach.price).toBe(220); // 100 + 120
            expect(sleeperCoach.seatsLeft).toBe(8); // min(10, 8)
            expect(acCoach.price).toBe(420); // 200 + 220
            expect(acCoach.seatsLeft).toBe(5); // min(5, 6)
            expect(unavailableCoach).toBeDefined(); // Still present as availableOnly=false
            expect(unavailableCoach.seatsLeft).toBe(0); // min(0, 2)
        });

        it('should handle "availableOnly=true" filter', async () => {
            req.query.availableOnly = 'true';
            Train.find.mockReturnValue({ lean: jest.fn().mockResolvedValue([mockTrain]) });
            Schedule.find.mockReturnValue({ lean: jest.fn().mockResolvedValue([mockSchedule]) });

            await findJourneys(req, res);
            
            const data = res._getJSONData();
            const results = data.resultsByDate['2025-11-20'];
            expect(results[0].coaches).toHaveLength(2); // B1 coach has 0 seats, so it should be filtered out
            expect(results[0].coaches.find(c => c.coachId === 'B1')).toBeUndefined();
        });
        
        it('should handle "acOnly=true" filter', async () => {
            req.query.acOnly = 'true';
            Train.find.mockReturnValue({ lean: jest.fn().mockResolvedValue([mockTrain]) });
            Schedule.find.mockReturnValue({ lean: jest.fn().mockResolvedValue([mockSchedule]) });

            await findJourneys(req, res);
            
            const data = res._getJSONData();
            const results = data.resultsByDate['2025-11-20'];
            expect(results[0].coaches).toHaveLength(2); // S1 coach is not AC, should be filtered
            expect(results[0].coaches.find(c => c.coachId === 'S1')).toBeUndefined();
        });

        it('should return empty results if no trains are found', async () => {
            Train.find.mockReturnValue({ lean: jest.fn().mockResolvedValue([]) });
            
            await findJourneys(req, res);
            
            expect(res.statusCode).toBe(200);
            expect(res._getJSONData().resultsByDate).toEqual({});
        });
        
        it('should return empty results if journey direction is invalid (from index >= to index)', async () => {
            req.query = { from: 'DST', to: 'SRC', date: '2025-11-20' }; // Reversed direction
            Train.find.mockReturnValue({ lean: jest.fn().mockResolvedValue([mockTrain]) });
            Schedule.find.mockReturnValue({ lean: jest.fn().mockResolvedValue([mockSchedule]) });

            await findJourneys(req, res);

            expect(res.statusCode).toBe(200);
            expect(res._getJSONData().resultsByDate).toEqual({});
        });

        it('should correctly sort results by duration', async () => {
            req.query.sortBy = 'duration';
            const fasterTrain = { ...mockTrain, _id: 'train2', number: '54321', stops: [{index: 0, code: 'SRC', departureTime: '11:00'}, {index: 1, code: 'DST', arrivalTime: '13:00'}] };
            const fasterSchedule = { ...mockSchedule, _id: 'schedule2', trainId: 'train2' };
            
            Train.find.mockReturnValue({ lean: jest.fn().mockResolvedValue([mockTrain, fasterTrain]) });
            Schedule.find.mockReturnValue({ lean: jest.fn().mockResolvedValue([mockSchedule, fasterSchedule]) });

            await findJourneys(req, res);

            const results = res._getJSONData().resultsByDate['2025-11-20'];
            expect(results[0].trainNumber).toBe('54321'); // Faster train (2h duration)
            expect(results[1].trainNumber).toBe('12345'); // Slower train (4h duration)
        });

        it('should log an error and return 500 on database failure', async () => {
            const consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
            Train.find.mockReturnValue({ lean: jest.fn().mockRejectedValue(new Error('DB Error')) });

            await findJourneys(req, res);

            expect(res.statusCode).toBe(500);
            expect(res._getJSONData().error).toBe('Internal server error.');
            expect(consoleErrorSpy).toHaveBeenCalled();
            consoleErrorSpy.mockRestore();
        });
    });

    // --- getDynamicPrice Tests ---
    describe('getDynamicPrice', () => {
        beforeEach(() => {
            process.env.PRICING_SERVICE_URL = 'http://pricing.test';
            process.env.INTERNAL_API_SECRET = 'secret';
            req.body = { trainId: mockTrainId, scheduleId: mockScheduleId };
        });

        it('should successfully proxy the request to the pricing service', async () => {
            const mockPriceResponse = { finalPrice: 123, breakdown: {} };
            axios.post.mockResolvedValue({ data: mockPriceResponse });

            await getDynamicPrice(req, res);

            expect(axios.post).toHaveBeenCalledWith(
                `${process.env.PRICING_SERVICE_URL}/calculate-price`,
                req.body,
                { headers: { 'x-internal-secret': process.env.INTERNAL_API_SECRET } }
            );
            expect(res.statusCode).toBe(200);
            expect(res._getJSONData()).toEqual(mockPriceResponse);
        });

        it('should forward the error response from the pricing service', async () => {
            const errorResponse = {
                response: {
                    status: 404,
                    data: { error: 'Schedule not found in pricing service' }
                }
            };
            axios.post.mockRejectedValue(errorResponse);

            await getDynamicPrice(req, res);

            expect(res.statusCode).toBe(404);
            expect(res._getJSONData()).toEqual(errorResponse.response.data);
        });

        it('should return 500 for a non-service related error', async () => {
            axios.post.mockRejectedValue(new Error('Network Error'));

            await getDynamicPrice(req, res);

            expect(res.statusCode).toBe(500);
            expect(res._getJSONData().error).toBe('Failed to fetch dynamic price.');
        });
    });
});