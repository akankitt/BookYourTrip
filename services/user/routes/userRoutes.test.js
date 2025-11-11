// routes/userRoutes.test.js - Unit tests for user routes

const express = require('express');
const request = require('supertest');

// Mock the controller
const mockGetProfile = jest.fn();
const mockUpdateProfile = jest.fn();
const mockChangeEmail = jest.fn();
const mockChangePassword = jest.fn();

jest.mock('../controllers/userController', () => ({
    getProfile: mockGetProfile,
    updateProfile: mockUpdateProfile,
    changeEmail: mockChangeEmail,
    changePassword: mockChangePassword
}));

jest.mock('../middlewares/validationMiddleware', () => (req, res, next) => next());

jest.mock('../validators/userValidator', () => ({
    updateProfileValidator: [],
    changeEmailValidator: [],
    changePasswordValidator: []
}));

const userRoutes = require('./userRoutes');

describe('User Routes', () => {
    let app;

    beforeEach(() => {
        app = express();
        app.use(express.json());
        app.use('/api', userRoutes);
        jest.clearAllMocks();
    });

    describe('GET /api/profile', () => {
        it('should call getProfile controller', async () => {
            mockGetProfile.mockImplementation((req, res) => {
                res.status(200).json({ name: 'Test User' });
            });

            const response = await request(app).get('/api/profile');

            expect(response.status).toBe(200);
            expect(mockGetProfile).toHaveBeenCalled();
        });
    });

    describe('PUT /api/profile', () => {
        it('should call updateProfile controller', async () => {
            mockUpdateProfile.mockImplementation((req, res) => {
                res.status(200).json({ message: 'Updated' });
            });

            const response = await request(app)
                .put('/api/profile')
                .send({ name: 'New Name' });

            expect(response.status).toBe(200);
            expect(mockUpdateProfile).toHaveBeenCalled();
        });
    });

    describe('PUT /api/profile/change-email', () => {
        it('should call changeEmail controller', async () => {
            mockChangeEmail.mockImplementation((req, res) => {
                res.status(200).json({ message: 'Email changed' });
            });

            const response = await request(app)
                .put('/api/profile/change-email')
                .send({ newEmail: 'new@example.com', password: 'pass123' });

            expect(response.status).toBe(200);
            expect(mockChangeEmail).toHaveBeenCalled();
        });
    });

    describe('PUT /api/profile/change-password', () => {
        it('should call changePassword controller', async () => {
            mockChangePassword.mockImplementation((req, res) => {
                res.status(200).json({ message: 'Password changed' });
            });

            const response = await request(app)
                .put('/api/profile/change-password')
                .send({ currentPassword: 'old123', newPassword: 'new123' });

            expect(response.status).toBe(200);
            expect(mockChangePassword).toHaveBeenCalled();
        });
    });
});
