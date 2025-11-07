const httpMocks = require('node-mocks-http');
const mongoose = require('mongoose');

// --- 1. DEFINE ALL MOCK VARIABLES ---
const mockBookingSave = jest.fn();
const mockBookingFindById = jest.fn();
const mockBookingFindOne = jest.fn();
const mockBookingFindByIdAndUpdate = jest.fn();
const mockBookingFindOneAndUpdate = jest.fn();
const mockBookingUpdateOne = jest.fn();
const mockBookingFind = jest.fn();
const mockBookingCreate = jest.fn();
const mockScheduleFindById = jest.fn();
const mockTrainFindById = jest.fn();
const mockSendToQueue = jest.fn();
const mockAxiosPost = jest.fn();
const mockAxiosGet = jest.fn();

// --- 2. DEFINE ALL MOCKS ---
jest.mock('../models/bookingModel', () => ({
    create: mockBookingCreate,
    findById: mockBookingFindById,
    findOne: mockBookingFindOne,
    findByIdAndUpdate: mockBookingFindByIdAndUpdate,
    findOneAndUpdate: mockBookingFindOneAndUpdate,
    updateOne: mockBookingUpdateOne,
    find: mockBookingFind,
}));

jest.mock('../models/scheduleModel', () => ({
    findById: mockScheduleFindById,
}));

jest.mock('../models/trainModel', () => ({
    findById: mockTrainFindById,
}));

jest.mock('../services/queue', () => ({
    sendToQueue: mockSendToQueue,
}));

jest.mock('axios', () => ({
    post: mockAxiosPost,
    get: mockAxiosGet,
}));

// --- 3. REQUIRE THE CONTROLLER ---
const { createBooking, initiatePayment, getBookingStatus, cancelBooking, getUserBookings } = require('./bookingController');

// --- 4. MOCK MONGOOSE INTERNALS (Session) ---
const mockSession = {
    startTransaction: jest.fn(),
    commitTransaction: jest.fn(),
    abortTransaction: jest.fn(),
    endSession: jest.fn(),
};

// --- Global Test Setup ---
process.env.BOOKING_QUEUE_NAME = 'booking-queue';
process.env.PRICING_SERVICE_URL = 'http://pricing-service.test';
process.env.INTERNAL_API_SECRET = 'test-secret';
process.env.PAYMENT_SERVICE_URL = 'http://payment-service.test';
process.env.SEAT_RELEASE_QUEUE_NAME = 'seat-release-queue';

const mockUserId = '60d5ec49f72d4b001f8e8b1a';
const mockBookingId = '60d5ec49f72d4b001f8e8b1b';
const mockScheduleId = '60d5ec49f72d4b001f8e8b1c';
const mockTrainId = '60d5ec49f72d4b001f8e8b1d';
const mockPaymentIntentId = 'pi_123456789';

const mockUserInfo = { userId: mockUserId, name: 'Test User' };
const mockUserInfoHeader = JSON.stringify(mockUserInfo);

// --- 5. RUN TESTS ---
describe('Booking Controller', () => {

    let req, res;

    beforeEach(() => {
        // This resets all mock implementations AND call counts
        jest.resetAllMocks();

        // ✅ FIX: Re-apply spies AFTER resetAllMocks()
        // This fixes all the 401 errors
        jest.spyOn(mongoose, 'startSession').mockImplementation(() => Promise.resolve(mockSession));
        jest.spyOn(mongoose.Types.ObjectId, 'isValid').mockImplementation((id) => /^[0-9a-fA-F]{24}$/.test(id));

        // Create fresh req/res objects
        req = httpMocks.createRequest({
            headers: { 'x-user-info': mockUserInfoHeader },
        });
        res = httpMocks.createResponse();

        // Set up default chainable mocks for Mongoose
        const chainable = (returnValue) => ({
            lean: jest.fn().mockResolvedValue(returnValue),
            session: jest.fn().mockImplementation((session) => {
                if (session) {
                    return Promise.resolve(returnValue);
                }
                return this; 
            }),
            sort: jest.fn().mockReturnThis(),
            exec: jest.fn().mockResolvedValue(returnValue),
        });

        // Set default return values for all find operations
        mockBookingFindById.mockReturnValue(chainable(null));
        mockBookingFindOne.mockReturnValue(chainable(null));
        mockBookingFindByIdAndUpdate.mockResolvedValue(null);
        mockBookingFindOneAndUpdate.mockReturnValue(chainable(null));
        mockBookingUpdateOne.mockResolvedValue({ n: 0, nModified: 0 });
        mockBookingFind.mockReturnValue(chainable([]));
        mockScheduleFindById.mockReturnValue(chainable(null));
        mockTrainFindById.mockReturnValue(chainable(null));
    });

    // --- createBooking Tests ---
    describe('createBooking', () => {
        beforeEach(() => {
            req.body = {
                trainId: mockTrainId,
                scheduleId: mockScheduleId,
                fromIndex: 0,
                toIndex: 1,
                fromStationCode: 'SRC',
                toStationCode: 'DST',
                coachId: 'S1',
                numberOfSeats: 2,
            };

            // Mock a valid schedule
            mockScheduleFindById.mockReturnValue({
                lean: jest.fn().mockResolvedValue({
                    _id: mockScheduleId,
                    trainId: mockTrainId,
                    date: new Date('2025-11-10T00:00:00.000Z'),
                    legs: [{
                        startStationIndex: 0,
                        endStationIndex: 1,
                        detailsByCoach: [{ coachId: 'S1', price: 100, seatsLeft: 50 }]
                    }]
                })
            });

            // Mock a valid train
            mockTrainFindById.mockReturnValue({
                lean: jest.fn().mockResolvedValue({
                    _id: mockTrainId,
                    stops: [
                        { index: 0, stationCode: 'SRC', departureTime: '10:00', dayOffset: 0 },
                        { index: 1, stationCode: 'DST', arrivalTime: '12:00', dayOffset: 0 }
                    ]
                })
            });

            // Mock pricing service
            mockAxiosPost.mockResolvedValue({
                data: {
                    finalPrice: 110,
                    breakdown: { basePrice: 100, demandSurcharge: 10 }
                }
            });

            // Mock booking creation
            mockBookingCreate.mockResolvedValue({
                _id: mockBookingId,
                status: 'PENDING',
                finalPrice: 220,
            });
        });

        it('should successfully create a PENDING booking', async () => {
            await createBooking(req, res);

            expect(mockScheduleFindById).toHaveBeenCalledWith(mockScheduleId);
            expect(mockTrainFindById).toHaveBeenCalledWith(mockTrainId);
            expect(mockAxiosPost).toHaveBeenCalledWith(
                `${process.env.PRICING_SERVICE_URL}/calculate-price`,
                expect.any(Object),
                expect.any(Object)
            );
            
            const expectedStartTime = new Date('2025-11-10T10:00:00.000Z');
            const expectedEndTime = new Date('2025-11-10T12:00:00.000Z');

            expect(mockBookingCreate).toHaveBeenCalledWith(expect.objectContaining({
                userId: mockUserId,
                status: 'PENDING',
                finalPrice: 220,
                journeyStartTime: expectedStartTime,
                journeyEndTime: expectedEndTime,
            }));
            expect(mockSendToQueue).toHaveBeenCalledWith(process.env.BOOKING_QUEUE_NAME, { bookingId: mockBookingId });
            expect(res.statusCode).toBe(202);
            expect(res._getJSONData().bookingId).toBe(mockBookingId);
        });

        it('should return 401 if x-user-info header is missing', async () => {
            req.headers = {}; 
            await createBooking(req, res);
            expect(res.statusCode).toBe(401);
            expect(res._getJSONData().error).toContain('Not authorized');
        });

        it('should return 400 for missing required fields', async () => {
            delete req.body.trainId;
            await createBooking(req, res);
            expect(res.statusCode).toBe(400);
            expect(res._getJSONData().error).toContain('Missing required fields: trainId');
        });
        
        it('should return 409 if insufficient seats are available', async () => {
            mockScheduleFindById.mockReturnValue({
                lean: jest.fn().mockResolvedValue({
                    _id: mockScheduleId,
                    trainId: mockTrainId,
                    legs: [{
                        startStationIndex: 0,
                        endStationIndex: 1,
                        detailsByCoach: [{ coachId: 'S1', price: 100, seatsLeft: 1 }]
                    }]
                })
            });

            await createBooking(req, res);
            expect(res.statusCode).toBe(409);
            expect(res._getJSONData().error).toContain('Insufficient seats');
        });

        it('should return 503 if queue publish fails', async () => {
            mockSendToQueue.mockImplementation(() => {
                throw new Error('Queue is down');
            });
            mockBookingFindByIdAndUpdate.mockResolvedValue(null); 

            await createBooking(req, res);
            
            expect(mockBookingCreate).toHaveBeenCalled();
            expect(mockSendToQueue).toHaveBeenCalled();
            expect(mockBookingFindByIdAndUpdate).toHaveBeenCalledWith(mockBookingId, {
                status: 'FAILED',
                failureReason: 'QUEUE_PUBLISH_FAILED'
            });
            expect(res.statusCode).toBe(503);
            expect(res._getJSONData().error).toContain('Booking queue unavailable');
        });
    });

    // --- initiatePayment Tests ---
    describe('initiatePayment', () => {
        beforeEach(() => {
            req.params = { bookingId: mockBookingId };
        });

        it('should create a new payment intent for a RESERVED booking', async () => {
            const mockReservedBooking = {
                _id: mockBookingId,
                userId: mockUserId,
                status: 'RESERVED',
                finalPrice: 220,
            };
            mockBookingFindOne.mockReturnValue({ lean: jest.fn().mockResolvedValue(mockReservedBooking) });

            mockAxiosPost.mockResolvedValue({
                data: { paymentIntentId: mockPaymentIntentId, clientSecret: 'pi_secret_123' }
            });
            
            mockBookingFindOneAndUpdate.mockReturnValue({ lean: jest.fn().mockResolvedValue({
                ...mockReservedBooking,
                paymentIntentId: mockPaymentIntentId
            })});

            await initiatePayment(req, res);

            expect(mockBookingFindOne).toHaveBeenCalledWith({ _id: mockBookingId, userId: mockUserId });
            expect(mockAxiosPost).toHaveBeenCalledWith(
                `${process.env.PAYMENT_SERVICE_URL}/create-intent`,
                { bookingId: mockBookingId, amount: 220 },
                expect.any(Object)
            );
            expect(mockBookingFindOneAndUpdate).toHaveBeenCalled();
            expect(res.statusCode).toBe(200);
            expect(res._getJSONData().paymentIntentId).toBe(mockPaymentIntentId);
        });

        it('should return an existing payment intent if one is found', async () => {
            const mockBookingWithPI = {
                _id: mockBookingId,
                userId: mockUserId,
                status: 'RESERVED',
                finalPrice: 220,
                paymentIntentId: mockPaymentIntentId,
            };
            mockBookingFindOne.mockReturnValue({ lean: jest.fn().mockResolvedValue(mockBookingWithPI) });

            mockAxiosGet.mockResolvedValue({
                data: { clientSecret: 'pi_secret_refetched' }
            });

            await initiatePayment(req, res);

            expect(mockBookingFindOne).toHaveBeenCalled();
            expect(mockAxiosGet).toHaveBeenCalledWith(
                `${process.env.PAYMENT_SERVICE_URL}/payment-intent/${mockPaymentIntentId}`,
                expect.any(Object)
            );
            expect(mockAxiosPost).not.toHaveBeenCalled();
            expect(res.statusCode).toBe(200);
            expect(res._getJSONData().paymentClientSecret).toBe('pi_secret_refetched');
        });

        it('should return 409 if booking is not in RESERVED state', async () => {
            const mockConfirmedBooking = {
                _id: mockBookingId,
                userId: mockUserId,
                status: 'CONFIRMED',
            };
            mockBookingFindOne.mockReturnValue({ lean: jest.fn().mockResolvedValue(mockConfirmedBooking) });
            
            await initiatePayment(req, res);
            
            expect(res.statusCode).toBe(409);
            expect(res._getJSONData().error).toContain('state: CONFIRMED');
        });
    });

    // --- getBookingStatus Tests ---
    describe('getBookingStatus', () => {
        beforeEach(() => {
            req.params = { bookingId: mockBookingId };
        });

        it('should return booking status for the correct user', async () => {
            const mockBooking = { _id: mockBookingId, userId: mockUserId, status: 'PENDING' };
            mockBookingFindById.mockReturnValue({ lean: jest.fn().mockResolvedValue(mockBooking) });

            await getBookingStatus(req, res);

            expect(mockBookingFindById).toHaveBeenCalledWith(mockBookingId);
            expect(res.statusCode).toBe(200);
            expect(res._getJSONData().status).toBe('PENDING');
        });

        it('should return 403 if booking belongs to another user', async () => {
            const mockBooking = { _id: mockBookingId, userId: 'other-user-id', status: 'PENDING' };
            mockBookingFindById.mockReturnValue({ lean: jest.fn().mockResolvedValue(mockBooking) });

            await getBookingStatus(req, res);

            expect(res.statusCode).toBe(403);
            expect(res._getJSONData().error).toContain('Forbidden');
        });
    });

    // --- cancelBooking Tests ---
    describe('cancelBooking', () => {
        
        // ✅ FIX 2: Declare variable in the 'describe' scope
        let mockConfirmedBooking;

        beforeEach(() => {
            const futureTime = new Date(Date.now() + 5 * 24 * 60 * 60 * 1000);
            
            // ✅ FIX 2: Assign the variable here (no 'const')
            mockConfirmedBooking = {
                _id: mockBookingId,
                userId: mockUserId,
                status: 'CONFIRMED',
                journeyStartTime: futureTime,
                paymentIntentId: mockPaymentIntentId,
                unitPrice: 300,
                basePricePerSeat: 280,
                finalPrice: 600,
                numberOfSeats: 2,
                save: mockBookingSave,
            };
            
            req.params = { bookingId: mockBookingId };
            
            mockBookingFindOne.mockReturnValue({
                session: jest.fn().mockResolvedValue(mockConfirmedBooking),
            });
            mockAxiosPost.mockResolvedValue({ data: { status: 'success' } });
        });
        
        it('should successfully cancel a booking and issue a refund', async () => {
            await cancelBooking(req, res);

            expect(mongoose.startSession).toHaveBeenCalled();
            expect(mockSession.startTransaction).toHaveBeenCalled();
            expect(mockBookingFindOne).toHaveBeenCalledWith({ _id: mockBookingId, userId: mockUserId });
            
            const expectedPenalty = 400; // min(300, 200) * 2
            const expectedRefund = 200;  // 600 - 400
            
            expect(mockAxiosPost).toHaveBeenCalledWith(
                `${process.env.PAYMENT_SERVICE_URL}/process-refund`,
                expect.objectContaining({
                    paymentIntentId: mockPaymentIntentId,
                    amount: expectedRefund,
                }),
                expect.any(Object)
            );
            
            expect(mockBookingSave).toHaveBeenCalledWith({ session: mockSession });
            // The object is mutated, so we can check its properties
            expect(mockConfirmedBooking.status).toBe('CANCELLED');
            expect(mockConfirmedBooking.cancellationPenalty).toBe(expectedPenalty);
            expect(mockConfirmedBooking.refundAmount).toBe(expectedRefund);

            expect(mockSendToQueue).toHaveBeenCalledWith(
                process.env.SEAT_RELEASE_QUEUE_NAME,
                expect.objectContaining({ bookingId: mockBookingId, reason: 'CANCELLATION' })
            );

            expect(mockSession.commitTransaction).toHaveBeenCalled();
            expect(mockSession.endSession).toHaveBeenCalled();
            expect(res.statusCode).toBe(200);
            expect(res._getJSONData().status).toBe('CANCELLED');
        });

        it('should return 409 if cancellation period is over (train departed)', async () => {
            const pastTime = new Date(Date.now() - 1000);
            // This works now because mockConfirmedBooking is in scope
            const mockDepartedBooking = { ...mockConfirmedBooking, journeyStartTime: pastTime }; 
            mockBookingFindOne.mockReturnValue({
                session: jest.fn().mockResolvedValue(mockDepartedBooking),
            });

            await cancelBooking(req, res);
            
            expect(res.statusCode).toBe(409);
            expect(res._getJSONData().error).toContain('train has departed');
            expect(mockSession.abortTransaction).toHaveBeenCalled();
            expect(mockAxiosPost).not.toHaveBeenCalled();
            expect(mockSession.endSession).toHaveBeenCalled();
        });

        it('should return 409 if cancellation period is over (within 48 hours)', async () => {
            const soonTime = new Date(Date.now() + 24 * 60 * 60 * 1000);
            const mockSoonBooking = { ...mockConfirmedBooking, journeyStartTime: soonTime };
            mockBookingFindOne.mockReturnValue({
                session: jest.fn().mockResolvedValue(mockSoonBooking),
            });
        
            await cancelBooking(req, res);
            
            expect(res.statusCode).toBe(409);
            expect(res._getJSONData().error).toContain('cancellation period is over');
            expect(mockSession.abortTransaction).toHaveBeenCalled();
            expect(mockAxiosPost).not.toHaveBeenCalled();
            expect(mockSession.endSession).toHaveBeenCalled();
        });
        
        it('should return 502 if refund fails', async () => {
            mockAxiosPost.mockRejectedValue(new Error('Refund service down'));

            await cancelBooking(req, res);
            
            expect(mockSession.startTransaction).toHaveBeenCalled();
            expect(mockAxiosPost).toHaveBeenCalled();
            expect(mockSession.abortTransaction).toHaveBeenCalled();
            expect(mockBookingSave).not.toHaveBeenCalled();
            expect(mockSendToQueue).not.toHaveBeenCalled();
            expect(res.statusCode).toBe(502);
            expect(res._getJSONData().error).toContain('Failed to process refund');
            expect(mockSession.endSession).toHaveBeenCalled();
        });
    });

    // --- getUserBookings Tests ---
    describe('getUserBookings', () => {
        it('should return a list of bookings for the user', async () => {
            const mockBookingsList = [
                { _id: '1', status: 'CONFIRMED' },
                { _id: '2', status: 'CANCELLED' }
            ];
            mockBookingFind.mockReturnValue({
                sort: jest.fn().mockReturnThis(),
                lean: jest.fn().mockResolvedValue(mockBookingsList),
            });
            
            await getUserBookings(req, res);

            expect(mockBookingFind).toHaveBeenCalledWith({ userId: mockUserId });
            expect(mockBookingFind.mock.results[0].value.sort).toHaveBeenCalledWith({ createdAt: -1 });
            expect(mockBookingFind.mock.results[0].value.lean).toHaveBeenCalled();
            
            expect(res.statusCode).toBe(200);
            expect(res._getJSONData()).toEqual(mockBookingsList);
        });
    });
});