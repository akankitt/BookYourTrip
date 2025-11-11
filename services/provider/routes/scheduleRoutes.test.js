// routes/scheduleRoutes.test.js - Unit tests for schedule routes

const express = require('express');
const request = require('supertest');

// Mock controllers
const mockCreateSchedule = jest.fn();
const mockGetSchedulesForTrain = jest.fn();
const mockGetAllProviderSchedules = jest.fn();
const mockUpdateSchedule = jest.fn();
const mockDeleteSchedule = jest.fn();

jest.mock('../controllers/scheduleController', () => ({
    createSchedule: mockCreateSchedule,
    getSchedulesForTrain: mockGetSchedulesForTrain,
    getAllProviderSchedules: mockGetAllProviderSchedules,
    updateSchedule: mockUpdateSchedule,
    deleteSchedule: mockDeleteSchedule
}));

jest.mock('../middlewares/validationMiddleware', () => ({
    handleValidationErrors: (req, res, next) => next()
}));

jest.mock('../validators/scheduleValidators', () => ({
    validateScheduleCreation: [],
    validateScheduleUpdate: [],
    validateMongoIdInParams: [],
    validateTrainIdInParams: []
}));

const scheduleRoutes = require('./scheduleRoutes');

describe('Schedule Routes', () => {
    let app;

    beforeEach(() => {
        app = express();
        app.use(express.json());
        app.use('/api/schedules', scheduleRoutes);
        jest.clearAllMocks();
    });

    describe('POST /api/schedules', () => {
        it('should call createSchedule controller', async () => {
            mockCreateSchedule.mockImplementation((req, res) => {
                res.status(201).json({ _id: '123' });
            });

            const response = await request(app)
                .post('/api/schedules')
                .send({ trainId: '123', date: '2025-12-01' });

            expect(response.status).toBe(201);
            expect(mockCreateSchedule).toHaveBeenCalled();
        });
    });

    describe('GET /api/schedules', () => {
        it('should call getAllProviderSchedules controller', async () => {
            mockGetAllProviderSchedules.mockImplementation((req, res) => {
                res.status(200).json([]);
            });

            const response = await request(app)
                .get('/api/schedules');

            expect(response.status).toBe(200);
            expect(mockGetAllProviderSchedules).toHaveBeenCalled();
        });
    });

    describe('GET /api/schedules/train/:trainId', () => {
        it('should call getSchedulesForTrain controller', async () => {
            mockGetSchedulesForTrain.mockImplementation((req, res) => {
                res.status(200).json([]);
            });

            const response = await request(app)
                .get('/api/schedules/train/123');

            expect(response.status).toBe(200);
            expect(mockGetSchedulesForTrain).toHaveBeenCalled();
        });
    });

    describe('PUT /api/schedules/:id', () => {
        it('should call updateSchedule controller', async () => {
            mockUpdateSchedule.mockImplementation((req, res) => {
                res.status(200).json({ _id: '123' });
            });

            const response = await request(app)
                .put('/api/schedules/123')
                .send({ status: 'cancelled' });

            expect(response.status).toBe(200);
            expect(mockUpdateSchedule).toHaveBeenCalled();
        });
    });

    describe('DELETE /api/schedules/:id', () => {
        it('should call deleteSchedule controller', async () => {
            mockDeleteSchedule.mockImplementation((req, res) => {
                res.status(200).json({ message: 'Deleted' });
            });

            const response = await request(app)
                .delete('/api/schedules/123');

            expect(response.status).toBe(200);
            expect(mockDeleteSchedule).toHaveBeenCalled();
        });
    });
});
