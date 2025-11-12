// controllers/scheduleController.test.js - Unit tests for schedule controller

const httpMocks = require('node-mocks-http');
const Schedule = require('../models/scheduleModel');
const Train = require('../models/trainModel');

// Mock the models
jest.mock('../models/scheduleModel');
jest.mock('../models/trainModel');

const {
    createSchedule,
    getSchedulesForTrain,
    getAllProviderSchedules,
    updateSchedule,
    deleteSchedule
} = require('./scheduleController');

describe('Schedule Controller', () => {
    let req, res;
    const mockProviderId = '507f1f77bcf86cd799439011';
    const mockUserInfo = { userId: mockProviderId, name: 'Provider', role: 'provider' };

    beforeEach(() => {
        req = httpMocks.createRequest();
        res = httpMocks.createResponse();
        req.headers['x-user-info'] = JSON.stringify(mockUserInfo);
        jest.clearAllMocks();
    });

    describe('createSchedule', () => {
        it('should create a schedule successfully', async () => {
            const mockTrain = {
                _id: '507f1f77bcf86cd799439012',
                providerId: mockProviderId,
                stops: [
                    { index: 0, code: 'NDLS' },
                    { index: 1, code: 'BCT' }
                ]
            };

            const mockScheduleData = {
                trainId: mockTrain._id,
                date: new Date('2025-12-01'),
                status: 'active',
                legs: []
            };

            req.body = mockScheduleData;

            Train.findById.mockResolvedValue(mockTrain);
            
            const mockSave = jest.fn().mockResolvedValue(mockScheduleData);
            Schedule.mockImplementation(() => ({
                save: mockSave,
                ...mockScheduleData
            }));

            await createSchedule(req, res);

            expect(res.statusCode).toBe(201);
        });

        it('should return 404 if train not found', async () => {
            req.body = {
                trainId: '507f1f77bcf86cd799439012',
                date: new Date('2025-12-01')
            };

            Train.findById.mockResolvedValue(null);

            await createSchedule(req, res);

            expect(res.statusCode).toBe(404);
            const data = JSON.parse(res._getData());
            expect(data.error).toContain('Train not found');
        });

        it('should return 403 if provider does not own the train', async () => {
            const mockTrain = {
                _id: '507f1f77bcf86cd799439012',
                providerId: 'different-provider-id'
            };

            req.body = {
                trainId: mockTrain._id,
                date: new Date('2025-12-01')
            };

            Train.findById.mockResolvedValue(mockTrain);

            await createSchedule(req, res);

            expect(res.statusCode).toBe(403);
        });
    });

    describe('getSchedulesForTrain', () => {
        it('should return schedules for a train owned by provider', async () => {
            const mockTrain = {
                _id: '507f1f77bcf86cd799439012',
                providerId: mockProviderId
            };

            const mockSchedules = [
                { _id: '1', trainId: mockTrain._id, date: new Date('2025-12-01') },
                { _id: '2', trainId: mockTrain._id, date: new Date('2025-12-02') }
            ];

            req.params = { trainId: mockTrain._id };

            Train.findById.mockReturnValue({
                lean: jest.fn().mockResolvedValue(mockTrain)
            });
            Schedule.find.mockReturnValue({
                sort: jest.fn().mockReturnValue({
                    lean: jest.fn().mockResolvedValue(mockSchedules)
                })
            });

            await getSchedulesForTrain(req, res);

            expect(res.statusCode).toBe(200);
            const data = JSON.parse(res._getData());
            expect(data).toHaveLength(2);
        });

        it('should return 404 if train not found', async () => {
            req.params = { trainId: '507f1f77bcf86cd799439012' };

            Train.findById.mockReturnValue({
                lean: jest.fn().mockResolvedValue(null)
            });

            await getSchedulesForTrain(req, res);

            expect(res.statusCode).toBe(404);
        });

        it('should return 403 if provider does not own the train', async () => {
            const mockTrain = {
                _id: '507f1f77bcf86cd799439012',
                providerId: 'different-provider-id'
            };

            req.params = { trainId: mockTrain._id };

            Train.findById.mockReturnValue({
                lean: jest.fn().mockResolvedValue(mockTrain)
            });

            await getSchedulesForTrain(req, res);

            expect(res.statusCode).toBe(403);
        });
    });

    // Note: getScheduleById function doesn't exist in the actual controller
    // Commenting out this test suite
    /*
    describe('getScheduleById', () => {
        it('should return schedule if owned by provider', async () => {
            const mockSchedule = {
                _id: '507f1f77bcf86cd799439013',
                trainId: {
                    _id: '507f1f77bcf86cd799439012',
                    providerId: mockProviderId
                },
                date: new Date('2025-12-01')
            };

            req.params = { id: mockSchedule._id };

            Schedule.findById.mockReturnValue({
                populate: jest.fn().mockResolvedValue(mockSchedule)
            });

            await getScheduleById(req, res);

            expect(res.statusCode).toBe(200);
            const data = JSON.parse(res._getData());
            expect(data._id).toBe(mockSchedule._id);
        });

        it('should return 404 if schedule not found', async () => {
            req.params = { id: '507f1f77bcf86cd799439013' };

            Schedule.findById.mockReturnValue({
                populate: jest.fn().mockResolvedValue(null)
            });

            await getScheduleById(req, res);

            expect(res.statusCode).toBe(404);
        });
    });
    */

    describe('updateSchedule', () => {
        it('should update schedule successfully', async () => {
            const mockSchedule = {
                _id: '507f1f77bcf86cd799439013',
                trainId: {
                    _id: '507f1f77bcf86cd799439012',
                    providerId: mockProviderId
                },
                status: 'active',
                save: jest.fn().mockResolvedValue(true)
            };

            req.params = { id: mockSchedule._id };
            req.body = { status: 'cancelled' };

            Schedule.findById.mockReturnValue({
                populate: jest.fn().mockResolvedValue(mockSchedule)
            });

            await updateSchedule(req, res);

            expect(mockSchedule.save).toHaveBeenCalled();
            expect(res.statusCode).toBe(200);
        });

        it('should return 404 if schedule not found', async () => {
            req.params = { id: '507f1f77bcf86cd799439013' };
            req.body = { status: 'cancelled' };

            Schedule.findById.mockReturnValue({
                populate: jest.fn().mockResolvedValue(null)
            });

            await updateSchedule(req, res);

            expect(res.statusCode).toBe(404);
        });
    });

    describe('deleteSchedule', () => {
        it('should delete schedule successfully', async () => {
            const mockSchedule = {
                _id: '507f1f77bcf86cd799439013',
                trainId: {
                    _id: '507f1f77bcf86cd799439012',
                    providerId: mockProviderId
                }
            };

            req.params = { scheduleId: mockSchedule._id };

            Schedule.findById.mockReturnValue({
                populate: jest.fn().mockResolvedValue(mockSchedule)
            });
            Schedule.findByIdAndDelete.mockResolvedValue(mockSchedule);

            await deleteSchedule(req, res);

            expect(Schedule.findByIdAndDelete).toHaveBeenCalledWith(mockSchedule._id);
            expect(res.statusCode).toBe(200);
        });

        it('should return 404 if schedule not found', async () => {
            req.params = { scheduleId: '507f1f77bcf86cd799439013' };

            Schedule.findById.mockReturnValue({
                populate: jest.fn().mockResolvedValue(null)
            });

            await deleteSchedule(req, res);

            expect(res.statusCode).toBe(404);
        });
    });
});
