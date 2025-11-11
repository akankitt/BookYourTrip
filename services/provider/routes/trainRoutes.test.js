// routes/trainRoutes.test.js - Unit tests for train routes

const express = require('express');
const request = require('supertest');

// Mock controllers
const mockCreateTrain = jest.fn();
const mockGetMyTrains = jest.fn();
const mockGetTrainById = jest.fn();
const mockUpdateTrain = jest.fn();
const mockDeleteTrain = jest.fn();

jest.mock('../controllers/trainController', () => ({
    createTrain: mockCreateTrain,
    getMyTrains: mockGetMyTrains,
    getTrainById: mockGetTrainById,
    updateTrain: mockUpdateTrain,
    deleteTrain: mockDeleteTrain
}));

jest.mock('../middlewares/validationMiddleware', () => ({
    handleValidationErrors: (req, res, next) => next()
}));

jest.mock('../validators/trainValidators', () => ({
    validateTrainCreation: [],
    validateTrainUpdate: [],
    validateMongoIdInParams: []
}));

const trainRoutes = require('./trainRoutes');

describe('Train Routes', () => {
    let app;

    beforeEach(() => {
        app = express();
        app.use(express.json());
        app.use('/api', trainRoutes);
        jest.clearAllMocks();
    });

    describe('POST /api/trains', () => {
        it('should call createTrain controller', async () => {
            mockCreateTrain.mockImplementation((req, res) => {
                res.status(201).json({ _id: '123' });
            });

            const response = await request(app)
                .post('/api/trains')
                .send({ name: 'Express', number: '12345' });

            expect(response.status).toBe(201);
            expect(mockCreateTrain).toHaveBeenCalled();
        });
    });

    describe('GET /api/trains', () => {
        it('should call getMyTrains controller', async () => {
            mockGetMyTrains.mockImplementation((req, res) => {
                res.status(200).json([]);
            });

            const response = await request(app).get('/api/trains');

            expect(response.status).toBe(200);
            expect(mockGetMyTrains).toHaveBeenCalled();
        });
    });

    describe('GET /api/trains/:id', () => {
        it('should call getTrainById controller', async () => {
            mockGetTrainById.mockImplementation((req, res) => {
                res.status(200).json({ _id: '123' });
            });

            const response = await request(app).get('/api/trains/123');

            expect(response.status).toBe(200);
            expect(mockGetTrainById).toHaveBeenCalled();
        });
    });

    describe('PUT /api/trains/:id', () => {
        it('should call updateTrain controller', async () => {
            mockUpdateTrain.mockImplementation((req, res) => {
                res.status(200).json({ _id: '123' });
            });

            const response = await request(app)
                .put('/api/trains/123')
                .send({ name: 'Updated Express' });

            expect(response.status).toBe(200);
            expect(mockUpdateTrain).toHaveBeenCalled();
        });
    });

    describe('DELETE /api/trains/:id', () => {
        it('should call deleteTrain controller', async () => {
            mockDeleteTrain.mockImplementation((req, res) => {
                res.status(200).json({ message: 'Deleted' });
            });

            const response = await request(app).delete('/api/trains/123');

            expect(response.status).toBe(200);
            expect(mockDeleteTrain).toHaveBeenCalled();
        });
    });
});
