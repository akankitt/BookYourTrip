// routes/bookingRoutes.test.js - Unit tests for booking routes

const express = require('express');
const request = require('supertest');

// Mock the controller before requiring routes
const mockCreateBooking = jest.fn();
const mockInitiatePayment = jest.fn();
const mockGetBookingStatus = jest.fn();
const mockCancelBooking = jest.fn();
const mockGetUserBookings = jest.fn();

jest.mock('../controllers/bookingController', () => ({
    createBooking: mockCreateBooking,
    initiatePayment: mockInitiatePayment,
    getBookingStatus: mockGetBookingStatus,
    cancelBooking: mockCancelBooking,
    getUserBookings: mockGetUserBookings,
}));

jest.mock('../middlewares/verifyInternalRequest', () => (req, res, next) => next());

const bookingRoutes = require('./bookingRoutes');

describe('Booking Routes', () => {
    let app;

    beforeEach(() => {
        app = express();
        app.use(express.json());
        app.use('/api/bookings', bookingRoutes);
        jest.clearAllMocks();
    });

    describe('POST /api/bookings', () => {
        it('should call createBooking controller', async () => {
            mockCreateBooking.mockImplementation((req, res) => {
                res.status(201).json({ bookingId: '123' });
            });

            const response = await request(app)
                .post('/api/bookings')
                .send({ scheduleId: '123', seats: 2 });

            expect(response.status).toBe(201);
            expect(mockCreateBooking).toHaveBeenCalled();
        });
    });

    describe('POST /api/bookings/:id/initiate-payment', () => {
        it('should call initiatePayment controller', async () => {
            mockInitiatePayment.mockImplementation((req, res) => {
                res.status(200).json({ clientSecret: 'secret_123' });
            });

            const response = await request(app)
                .post('/api/bookings/123/initiate-payment');

            expect(response.status).toBe(200);
            expect(mockInitiatePayment).toHaveBeenCalled();
        });
    });

    describe('GET /api/bookings/:bookingId/status', () => {
        it('should call getBookingStatus controller', async () => {
            mockGetBookingStatus.mockImplementation((req, res) => {
                res.status(200).json({ status: 'CONFIRMED' });
            });

            const response = await request(app)
                .get('/api/bookings/123/status');

            expect(response.status).toBe(200);
            expect(mockGetBookingStatus).toHaveBeenCalled();
        });
    });

    describe('POST /api/bookings/:id/cancel', () => {
        it('should call cancelBooking controller', async () => {
            mockCancelBooking.mockImplementation((req, res) => {
                res.status(200).json({ message: 'Cancelled' });
            });

            const response = await request(app)
                .post('/api/bookings/123/cancel');

            expect(response.status).toBe(200);
            expect(mockCancelBooking).toHaveBeenCalled();
        });
    });

    describe('GET /api/bookings/user-bookings', () => {
        it('should call getUserBookings controller', async () => {
            mockGetUserBookings.mockImplementation((req, res) => {
                res.status(200).json({ bookings: [] });
            });

            const response = await request(app)
                .get('/api/bookings/user-bookings');

            expect(response.status).toBe(200);
            expect(mockGetUserBookings).toHaveBeenCalled();
        });
    });
});
