// __tests__/trainController.test.js

const httpMocks = require('node-mocks-http');
const mongoose = require('mongoose');

// --- 1. DEFINE MOCK VARIABLES ---
const mockTrainCreate = jest.fn();
const mockTrainFind = jest.fn();
const mockTrainFindById = jest.fn();
const mockTrainSave = jest.fn();
const mockTrainDeleteOne = jest.fn();

// --- 2. DEFINE MOCKS ---
jest.mock('../models/trainModel', () => ({
    create: mockTrainCreate,
    find: mockTrainFind,
    findById: mockTrainFindById,
}));

// --- 3. REQUIRE THE CONTROLLER ---
const { createTrain, getMyTrains, getTrainById, updateTrain, deleteTrain } = require('../controllers/trainController');

// --- 4. GLOBAL TEST SETUP ---
const mockProviderId = '60d5ec49f72d4b001f8e8b1a';
const mockOtherProviderId = '60d5ec49f72d4b001f8e8b1b';
const mockTrainId = '60d5ec49f72d4b001f8e8b1d';
const mockUserInfo = { userId: mockProviderId, name: 'Test Provider' };
const mockUserInfoHeader = JSON.stringify(mockUserInfo);

describe('Train Controller', () => {
    let req, res;

    beforeEach(() => {
        jest.resetAllMocks();

        req = httpMocks.createRequest({
            headers: { 'x-user-info': mockUserInfoHeader },
        });
        res = httpMocks.createResponse();

        // Setup default chainable mocks for Mongoose
        const chainable = (returnValue) => ({
            lean: jest.fn().mockResolvedValue(returnValue),
            sort: jest.fn().mockReturnThis(),
            exec: jest.fn().mockResolvedValue(returnValue),
        });

        mockTrainFind.mockReturnValue(chainable([]));
        mockTrainFindById.mockResolvedValue(null);
    });

    // --- createTrain Tests ---
    describe('createTrain', () => {
        beforeEach(() => {
            req.body = { number: '12345', name: 'Test Express', startStationCode: 'SRC', endStationCode: 'DST' };
        });

        it('should create a train successfully', async () => {
            const newTrain = { _id: mockTrainId, ...req.body, providerId: mockProviderId };
            mockTrainCreate.mockResolvedValue(newTrain);

            await createTrain(req, res);

            expect(mockTrainCreate).toHaveBeenCalledWith({ ...req.body, providerId: mockProviderId });
            expect(res.statusCode).toBe(201);
            expect(res._getJSONData()).toEqual(newTrain);
        });

        it('should return 409 if a train with the same number already exists', async () => {
            const error = {
                code: 11000,
                keyPattern: { number: 1 },
                keyValue: { number: '12345' },
            };
            mockTrainCreate.mockRejectedValue(error);

            await createTrain(req, res);

            expect(res.statusCode).toBe(409);
            expect(res._getJSONData().error).toContain("A train with number '12345' already exists.");
        });

        it('should return 400 for any other model validation error', async () => {
            mockTrainCreate.mockRejectedValue(new Error('Validation failed'));

            await createTrain(req, res);

            expect(res.statusCode).toBe(400);
            expect(res._getJSONData().error).toBe('Validation failed');
        });
    });

    // --- getMyTrains Tests ---
    describe('getMyTrains', () => {
        it('should return a list of trains for the provider', async () => {
            const trains = [{ _id: mockTrainId, name: 'Test Express' }];
            mockTrainFind.mockResolvedValue(trains);

            await getMyTrains(req, res);

            expect(mockTrainFind).toHaveBeenCalledWith({ providerId: mockProviderId });
            expect(res.statusCode).toBe(200);
            expect(res._getJSONData()).toEqual(trains);
        });
    });

    // --- getTrainById Tests ---
    describe('getTrainById', () => {
        beforeEach(() => {
            req.params = { id: mockTrainId };
        });

        it('should return a train if found and owned by the provider', async () => {
            const train = { _id: mockTrainId, providerId: mockProviderId };
            mockTrainFindById.mockResolvedValue(train);

            await getTrainById(req, res);

            expect(res.statusCode).toBe(200);
            expect(res._getJSONData()).toEqual(train);
        });

        it('should return 404 if train not found', async () => {
            mockTrainFindById.mockResolvedValue(null);

            await getTrainById(req, res);

            expect(res.statusCode).toBe(404);
            expect(res._getJSONData().error).toBe('Train not found');
        });

        it('should return 403 if the train is owned by another provider', async () => {
            const train = { _id: mockTrainId, providerId: mockOtherProviderId };
            mockTrainFindById.mockResolvedValue(train);

            await getTrainById(req, res);

            expect(res.statusCode).toBe(403);
            expect(res._getJSONData().error).toContain('Forbidden');
        });
    });

    // --- updateTrain Tests ---
    describe('updateTrain', () => {
        let mockTrainDocument;

        beforeEach(() => {
            req.params = { id: mockTrainId };
            req.body = { name: 'Updated Express' };
            
            mockTrainDocument = {
                _id: mockTrainId,
                name: 'Test Express',
                providerId: mockProviderId,
                startStationCode: 'SRC',
                endStationCode: 'DST',
                save: mockTrainSave.mockResolvedValue({ ...this, ...req.body }), // Mock the save method
                ...req.body,
            };

            mockTrainFindById.mockResolvedValue(mockTrainDocument);
        });
        
        it('should update a train successfully', async () => {
            await updateTrain(req, res);
            expect(mockTrainSave).toHaveBeenCalled();
            expect(res.statusCode).toBe(200);
            expect(res._getJSONData().name).toBe('Updated Express');
        });
        
        it('should return 400 if trying to change startStationCode', async () => {
            req.body.startStationCode = 'NEW_SRC';
            await updateTrain(req, res);
            expect(res.statusCode).toBe(400);
            expect(res._getJSONData().error).toContain('Changing the origin station');
        });
        
        it('should return 400 if trying to change endStationCode', async () => {
            req.body.endStationCode = 'NEW_DST';
            await updateTrain(req, res);
            expect(res.statusCode).toBe(400);
            expect(res._getJSONData().error).toContain('Changing the destination station');
        });
        
        it('should return 403 if trying to update a train owned by another provider', async () => {
            mockTrainDocument.providerId = mockOtherProviderId;
            await updateTrain(req, res);
            expect(res.statusCode).toBe(403);
        });
    });

    // --- deleteTrain Tests ---
    describe('deleteTrain', () => {
        beforeEach(() => {
            req.params = { id: mockTrainId };
            const mockTrain = {
                _id: mockTrainId,
                providerId: mockProviderId,
                deleteOne: mockTrainDeleteOne.mockResolvedValue({}),
            };
            mockTrainFindById.mockResolvedValue(mockTrain);
        });

        it('should delete a train successfully', async () => {
            await deleteTrain(req, res);
            expect(mockTrainDeleteOne).toHaveBeenCalled();
            expect(res.statusCode).toBe(200);
            expect(res._getJSONData().message).toBe('Train deleted successfully.');
        });
        
        it('should return 404 if train to delete is not found', async () => {
            mockTrainFindById.mockResolvedValue(null);
            await deleteTrain(req, res);
            expect(res.statusCode).toBe(404);
        });
        
        it('should return 403 if trying to delete a train owned by another provider', async () => {
            const mockTrain = { _id: mockTrainId, providerId: mockOtherProviderId };
            mockTrainFindById.mockResolvedValue(mockTrain);
            await deleteTrain(req, res);
            expect(res.statusCode).toBe(403);
        });
    });
});