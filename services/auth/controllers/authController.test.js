// controllers/authController.test.js - Unit tests for auth controller

const httpMocks = require('node-mocks-http');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const User = require('../models/userModel');
const { signup, login, refresh, logout } = require('./authController');

// Mock dependencies
jest.mock('../models/userModel');
jest.mock('bcrypt');
jest.mock('jsonwebtoken');

describe('Auth Controller', () => {
    let req, res;

    beforeEach(() => {
        req = httpMocks.createRequest();
        res = httpMocks.createResponse();
        jest.clearAllMocks();

        // Set environment variables
        process.env.ACCESS_TOKEN_SECRET = 'access-secret';
        process.env.REFRESH_TOKEN_SECRET = 'refresh-secret';
        process.env.ACCESS_TOKEN_EXPIRATION = '15m';
        process.env.REFRESH_TOKEN_EXPIRATION = '7d';
    });

    describe('signup', () => {
        it('should create a new user successfully', async () => {
            req.body = {
                email: 'test@example.com',
                password: 'password123',
                name: 'Test User',
                role: 'user'
            };

            User.findOne.mockResolvedValue(null);
            User.create.mockResolvedValue({
                _id: '123',
                email: 'test@example.com',
                name: 'Test User'
            });

            await signup(req, res);

            expect(res.statusCode).toBe(201);
            const data = JSON.parse(res._getData());
            expect(data).toHaveProperty('message', 'User created successfully.');
            expect(data).toHaveProperty('id', '123');
        });

        it('should return 409 if email already exists', async () => {
            req.body = {
                email: 'test@example.com',
                password: 'password123',
                name: 'Test User'
            };

            User.findOne.mockResolvedValue({ email: 'test@example.com' });

            await signup(req, res);

            expect(res.statusCode).toBe(409);
            const data = JSON.parse(res._getData());
            expect(data.error).toContain('already exists');
        });

        it('should return 500 on database error', async () => {
            req.body = {
                email: 'test@example.com',
                password: 'password123',
                name: 'Test User'
            };

            User.findOne.mockResolvedValue(null);
            User.create.mockRejectedValue(new Error('Database error'));

            await signup(req, res);

            expect(res.statusCode).toBe(500);
            const data = JSON.parse(res._getData());
            expect(data).toHaveProperty('error');
        });
    });

    describe('login', () => {
        it('should login successfully with valid credentials', async () => {
            req.body = {
                email: 'test@example.com',
                password: 'password123'
            };

            const mockUser = {
                _id: '123',
                email: 'test@example.com',
                name: 'Test User',
                role: 'user',
                passwordHash: 'hashedpassword',
                refreshTokens: [],
                meta: { lastLogin: null },
                save: jest.fn().mockResolvedValue(true)
            };

            User.findOne.mockResolvedValue(mockUser);
            bcrypt.compare.mockResolvedValue(true);
            jwt.sign.mockReturnValueOnce('access-token').mockReturnValueOnce('refresh-token');

            await login(req, res);

            expect(res.statusCode).toBe(200);
            const data = JSON.parse(res._getData());
            expect(data).toHaveProperty('accessToken', 'access-token');
            expect(data).toHaveProperty('role', 'user');
            expect(data).toHaveProperty('name', 'Test User');
        });

        it('should return 401 for non-existent user', async () => {
            req.body = {
                email: 'nonexistent@example.com',
                password: 'password123'
            };

            User.findOne.mockResolvedValue(null);

            await login(req, res);

            expect(res.statusCode).toBe(401);
            const data = JSON.parse(res._getData());
            expect(data.error).toContain('Invalid credentials');
        });

        it('should return 401 for invalid password', async () => {
            req.body = {
                email: 'test@example.com',
                password: 'wrongpassword'
            };

            const mockUser = {
                _id: '123',
                email: 'test@example.com',
                passwordHash: 'hashedpassword'
            };

            User.findOne.mockResolvedValue(mockUser);
            bcrypt.compare.mockResolvedValue(false);

            await login(req, res);

            expect(res.statusCode).toBe(401);
            const data = JSON.parse(res._getData());
            expect(data.error).toContain('Invalid credentials');
        });

        it('should return 400 for missing email or password', async () => {
            req.body = {
                email: 'test@example.com'
                // password missing
            };

            await login(req, res);

            expect(res.statusCode).toBe(400);
            const data = JSON.parse(res._getData());
            expect(data.error).toContain('required');
        });
    });

    describe('refresh', () => {
        it('should generate new access token with valid refresh token', async () => {
            req.cookies = {
                jwt: 'valid-refresh-token'
            };

            const mockUser = {
                _id: '123',
                role: 'user',
                refreshTokens: ['valid-refresh-token']
            };

            jwt.verify.mockReturnValue({ userId: '123', role: 'user' });
            User.findById.mockResolvedValue(mockUser);
            jwt.sign.mockReturnValue('new-access-token');

            await refresh(req, res);

            expect(res.statusCode).toBe(200);
            const data = JSON.parse(res._getData());
            expect(data).toHaveProperty('accessToken', 'new-access-token');
        });

        it('should return 401 for missing refresh token', async () => {
            req.cookies = {};

            await refresh(req, res);

            expect(res.statusCode).toBe(401);
            const data = JSON.parse(res._getData());
            expect(data.error).toContain('refresh token');
        });

        it('should return 403 for invalid refresh token', async () => {
            req.cookies = {
                jwt: 'invalid-token'
            };

            jwt.verify.mockImplementation(() => {
                throw new Error('Invalid token');
            });

            await refresh(req, res);

            expect(res.statusCode).toBe(403);
        });

        it('should return 403 for mismatched refresh token', async () => {
            req.cookies = {
                jwt: 'different-token'
            };

            const mockUser = {
                _id: '123',
                refreshTokens: ['stored-token']
            };

            jwt.verify.mockReturnValue({ userId: '123' });
            User.findById.mockResolvedValue(mockUser);

            await refresh(req, res);

            expect(res.statusCode).toBe(403);
        });
    });

    describe('logout', () => {
        it('should logout successfully', async () => {
            req.cookies = {
                jwt: 'valid-refresh-token'
            };

            jwt.verify.mockReturnValue({ userId: '123' });
            User.findByIdAndUpdate.mockResolvedValue(true);

            await logout(req, res);

            expect(res.statusCode).toBe(200);
            const data = JSON.parse(res._getData());
            expect(data.message).toContain('logged out');
        });

        it('should return 204 for missing refresh token', async () => {
            req.cookies = {};

            await logout(req, res);

            expect(res.statusCode).toBe(204);
        });

        it('should still logout even with invalid token', async () => {
            req.cookies = {
                jwt: 'invalid-token'
            };

            jwt.verify.mockImplementation(() => {
                throw new Error('Invalid token');
            });

            await logout(req, res);

            // Should still return 200 as logout catches errors
            expect(res.statusCode).toBe(200);
        });
    });
});
