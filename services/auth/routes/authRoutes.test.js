// routes/authRoutes.test.js - Unit tests for auth routes

const express = require('express');
const request = require('supertest');

// Mock controllers
const mockSignup = jest.fn();
const mockLogin = jest.fn();
const mockRefresh = jest.fn();
const mockLogout = jest.fn();
const mockGetMe = jest.fn();

jest.mock('../controllers/authController', () => ({
    signup: mockSignup,
    login: mockLogin,
    refresh: mockRefresh,
    logout: mockLogout,
    getMe: mockGetMe
}));

jest.mock('../validators/authValidators', () => ({
    signupValidator: [],
    loginValidator: []
}));

jest.mock('../middlewares/validationMiddleware', () => ({
    handleValidationErrors: (req, res, next) => next()
}));

jest.mock('../middlewares/authMiddleware', () => ({
    protect: (req, res, next) => next()
}));

jest.mock('../middlewares/verifyInternalRequest', () => (req, res, next) => next());

const authRoutes = require('./authRoutes');

describe('Auth Routes', () => {
    let app;

    beforeEach(() => {
        app = express();
        app.use(express.json());
        app.use('/api/auth', authRoutes);
        jest.clearAllMocks();
    });

    describe('POST /api/auth/signup', () => {
        it('should call signup controller', async () => {
            mockSignup.mockImplementation((req, res) => {
                res.status(201).json({ message: 'User created' });
            });

            const response = await request(app)
                .post('/api/auth/signup')
                .send({
                    email: 'test@example.com',
                    password: 'password123',
                    name: 'Test User'
                });

            expect(response.status).toBe(201);
            expect(mockSignup).toHaveBeenCalled();
        });
    });

    describe('POST /api/auth/login', () => {
        it('should call login controller', async () => {
            mockLogin.mockImplementation((req, res) => {
                res.status(200).json({ accessToken: 'token123' });
            });

            const response = await request(app)
                .post('/api/auth/login')
                .send({
                    email: 'test@example.com',
                    password: 'password123'
                });

            expect(response.status).toBe(200);
            expect(mockLogin).toHaveBeenCalled();
        });
    });

    describe('POST /api/auth/refresh', () => {
        it('should call refreshToken controller', async () => {
            mockRefresh.mockImplementation((req, res) => {
                res.status(200).json({ accessToken: 'newtoken123' });
            });

            const response = await request(app)
                .post('/api/auth/refresh')
                .send({ refreshToken: 'refresh123' });

            expect(response.status).toBe(200);
            expect(mockRefresh).toHaveBeenCalled();
        });
    });

    describe('POST /api/auth/logout', () => {
        it('should call logout controller', async () => {
            mockLogout.mockImplementation((req, res) => {
                res.status(200).json({ message: 'Logged out' });
            });

            const response = await request(app)
                .post('/api/auth/logout')
                .send({ refreshToken: 'refresh123' });

            expect(response.status).toBe(200);
            expect(mockLogout).toHaveBeenCalled();
        });
    });
});
