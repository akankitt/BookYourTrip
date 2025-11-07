//userController.test.js

const httpMocks = require('node-mocks-http');
const bcrypt = require('bcrypt');
const User = require('../models/userModel');
const { getProfile, updateProfile, changeEmail, changePassword } = require('../controllers/userController');

// --- 1. MOCK MODELS and LIBRARIES ---
jest.mock('../models/userModel');
jest.mock('bcrypt');

// --- 2. GLOBAL TEST SETUP ---
const mockUserId = '60d5ec49f72d4b001f8e8b1a';
const mockUserInfo = { userId: mockUserId, name: 'Test User', email: 'test@example.com' };
const mockUserInfoHeader = JSON.stringify(mockUserInfo);

describe('Profile Controller', () => {
    let req, res;
    let mockUser;
    // ✅ FIX: Create a separate object representing the expected JSON output
    let mockProfileData;

    beforeEach(() => {
        jest.resetAllMocks();
        req = httpMocks.createRequest({
            headers: { 'x-user-info': mockUserInfoHeader },
        });
        res = httpMocks.createResponse();

        mockUser = {
            _id: mockUserId,
            name: 'Test User',
            email: 'test@example.com',
            comparePassword: jest.fn(),
        };
        
        // ✅ FIX: This object is what we expect the API to actually return. It has no functions.
        mockProfileData = {
            _id: mockUserId,
            name: 'Test User',
            email: 'test@example.com',
        };

        User.findById.mockReturnValue({
            select: jest.fn().mockResolvedValue(mockUser),
        });
        User.findByIdAndUpdate.mockResolvedValue(mockUser);
        User.findOne.mockResolvedValue(null);
    });

    // --- getProfile Tests ---
    describe('getProfile', () => {
        it('should return the user profile for an authenticated user', async () => {
            User.findById.mockResolvedValue(mockUser);
            
            await getProfile(req, res);
            
            expect(User.findById).toHaveBeenCalledWith(mockUserId);
            expect(res.statusCode).toBe(200);
            expect(res._getJSONData()).toEqual(mockProfileData);
        });

        it('should return 404 if the user is not found', async () => {
            User.findById.mockResolvedValue(null);
            
            await getProfile(req, res);
            
            expect(res.statusCode).toBe(404);
            expect(res._getJSONData().error).toBe('User not found.');
        });

        it('should return 401 if x-user-info header is missing', async () => {
            req.headers = {};
            
            await getProfile(req, res);
            
            expect(res.statusCode).toBe(401);
        });
    });

    // --- updateProfile Tests ---
    describe('updateProfile', () => {
        it('should update the user name successfully', async () => {
            req.body = { name: 'New Name' };
            const updatedUser = { ...mockUser, name: 'New Name' };
            User.findByIdAndUpdate.mockResolvedValue(updatedUser);

            await updateProfile(req, res);

            expect(User.findByIdAndUpdate).toHaveBeenCalledWith(
                mockUserId,
                { $set: { name: 'New Name' } },
                expect.any(Object)
            );
            expect(res.statusCode).toBe(200);
            expect(res._getJSONData().name).toBe('New Name');
        });

        it('should return 400 if no valid fields are provided', async () => {
            req.body = {};
            
            await updateProfile(req, res);
            
            expect(res.statusCode).toBe(400);
            expect(res._getJSONData().error).toBe('No valid fields provided for update.');
        });

        it('should return 404 if the user to update is not found', async () => {
            req.body = { name: 'New Name' };
            User.findByIdAndUpdate.mockResolvedValue(null);
            
            await updateProfile(req, res);
            
            expect(res.statusCode).toBe(404);
        });
    });

    // --- changeEmail Tests ---
    describe('changeEmail', () => {
        beforeEach(() => {
            req.body = {
                newEmail: 'new.email@example.com',
                currentPassword: 'password123',
            };
        });

        it('should change the email successfully with the correct password', async () => {
            mockUser.comparePassword.mockResolvedValue(true);
            User.findOne.mockResolvedValue(null); // No other user has this email
            
            await changeEmail(req, res);

            expect(mockUser.comparePassword).toHaveBeenCalledWith('password123');
            expect(User.findByIdAndUpdate).toHaveBeenCalledWith(mockUserId, { $set: { email: 'new.email@example.com' } });
            expect(res.statusCode).toBe(200);
            expect(res._getJSONData().message).toBe('Email updated successfully.');
        });

        it('should return 401 for an incorrect password', async () => {
            mockUser.comparePassword.mockResolvedValue(false);
            
            await changeEmail(req, res);
            
            expect(res.statusCode).toBe(401);
            expect(res._getJSONData().error).toBe('Incorrect password.');
        });

        it('should return 409 if the new email is already in use by another user', async () => {
            mockUser.comparePassword.mockResolvedValue(true);
            const otherUser = { _id: 'otherUserId', email: 'new.email@example.com' };
            User.findOne.mockResolvedValue(otherUser);
            
            await changeEmail(req, res);
            
            expect(res.statusCode).toBe(409);
            expect(res._getJSONData().error).toBe('This email address is already in use.');
        });
        
        it('should succeed if the new email is already assigned to the current user', async () => {
            // This tests that the logic correctly ignores when an email is "in use" by the user themselves.
            mockUser.comparePassword.mockResolvedValue(true);
            req.body.newEmail = 'test@example.com'; // Use the user's current email
            User.findOne.mockResolvedValue(mockUser); // The email is found, but it's the same user.
        
            await changeEmail(req, res);
        
            expect(res.statusCode).toBe(200);
            expect(res._getJSONData().message).toBe('Email updated successfully.');
        });
    });

    // --- changePassword Tests ---
    describe('changePassword', () => {
        beforeEach(() => {
            req.body = {
                currentPassword: 'oldPassword',
                newPassword: 'newStrongPassword',
            };
        });

        it('should change the password successfully with the correct current password', async () => {
            mockUser.comparePassword.mockResolvedValue(true);
            bcrypt.hash.mockResolvedValue('hashedNewPassword');

            await changePassword(req, res);

            expect(mockUser.comparePassword).toHaveBeenCalledWith('oldPassword');
            expect(bcrypt.hash).toHaveBeenCalledWith('newStrongPassword', 10);
            expect(User.findByIdAndUpdate).toHaveBeenCalledWith(mockUserId, { $set: { passwordHash: 'hashedNewPassword' } });
            expect(res.statusCode).toBe(200);
            expect(res._getJSONData().message).toBe('Password updated successfully.');
        });

        it('should return 401 for an incorrect current password', async () => {
            mockUser.comparePassword.mockResolvedValue(false);
            
            await changePassword(req, res);
            
            expect(res.statusCode).toBe(401);
            expect(res._getJSONData().error).toBe('Incorrect current password.');
            expect(bcrypt.hash).not.toHaveBeenCalled();
        });

        it('should return 500 and log error if hashing fails', async () => {
            const consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
            mockUser.comparePassword.mockResolvedValue(true);
            const hashError = new Error('Hashing failed');
            bcrypt.hash.mockRejectedValue(hashError);

            await changePassword(req, res);

            expect(res.statusCode).toBe(500);
            expect(consoleErrorSpy).toHaveBeenCalledWith("Change Password Error:", hashError);
            consoleErrorSpy.mockRestore();
        });
    });
});