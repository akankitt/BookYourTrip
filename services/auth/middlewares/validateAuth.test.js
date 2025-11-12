// middlewares/validateAuth.test.js - Unit tests for auth middleware

const httpMocks = require('node-mocks-http');
const { protect } = require('./authMiddleware');

describe('protect Middleware', () => {
    let req, res, next;

    beforeEach(() => {
        req = httpMocks.createRequest();
        res = httpMocks.createResponse();
        next = jest.fn();
        jest.clearAllMocks();
    });

    it('should call next() with valid user info from gateway', () => {
        req.headers['x-user-info'] = JSON.stringify({
            userId: '123',
            role: 'user'
        });

        protect(req, res, next);

        expect(req.user.userId).toBe('123');
        expect(req.user.role).toBe('user');
        expect(next).toHaveBeenCalled();
    });

    it('should return 401 if x-user-info header is missing', () => {
        protect(req, res, next);

        expect(res.statusCode).toBe(401);
        expect(next).not.toHaveBeenCalled();
        const data = JSON.parse(res._getData());
        expect(data.error).toContain('Not authorized');
    });

    it('should return 401 if user info header is malformed', () => {
        req.headers['x-user-info'] = 'invalid-json';

        protect(req, res, next);

        expect(res.statusCode).toBe(401);
        expect(next).not.toHaveBeenCalled();
        const data = JSON.parse(res._getData());
        expect(data.error).toContain('malformed');
    });
});
