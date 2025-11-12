// routes/searchRoutes.test.js - Unit tests for search routes

const express = require('express');
const request = require('supertest');

// Mock the controller
const mockFindJourneys = jest.fn();
const mockGetDynamicPrice = jest.fn();

jest.mock('../controllers/searchController', () => ({
    findJourneys: mockFindJourneys,
    getDynamicPrice: mockGetDynamicPrice
}));

jest.mock('../middlewares/verifyInternalRequest', () => (req, res, next) => next());

const searchRoutes = require('./searchRoutes');

describe('Search Routes', () => {
    let app;

    beforeEach(() => {
        app = express();
        app.use(express.json());
        app.use('/api/search', searchRoutes);
        jest.clearAllMocks();
    });

    describe('GET /api/search', () => {
        it('should call findJourneys controller', async () => {
            mockFindJourneys.mockImplementation((req, res) => {
                res.status(200).json({ results: [] });
            });

            const response = await request(app)
                .get('/api/search')
                .query({ from: 'NDLS', to: 'BCT', date: '2025-12-01' });

            expect(response.status).toBe(200);
            expect(mockFindJourneys).toHaveBeenCalled();
        });
    });

    describe('POST /api/search/price', () => {
        it('should call getDynamicPrice controller', async () => {
            mockGetDynamicPrice.mockImplementation((req, res) => {
                res.status(200).json({ finalPrice: 1150 });
            });

            const response = await request(app)
                .post('/api/search/price')
                .send({ scheduleId: '123', fromIndex: 0, toIndex: 1 });

            expect(response.status).toBe(200);
            expect(mockGetDynamicPrice).toHaveBeenCalled();
        });
    });
});
