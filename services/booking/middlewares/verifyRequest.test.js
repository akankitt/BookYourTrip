// middlewares/verifyRequest.test.js - Unit tests for request verification middleware

const httpMocks = require('node-mocks-http');
const verifyInternalRequest = require('./verifyInternalRequest');

describe('verifyInternalRequest Middleware', () => {
    let req, res, next;

    beforeEach(() => {
        req = httpMocks.createRequest();
        res = httpMocks.createResponse();
        next = jest.fn();
        
        // Mock environment variable
        process.env.INTERNAL_API_SECRET = 'test-secret-key';
    });

    it('should call next() when correct internal secret is provided', () => {
        req.headers['x-internal-secret'] = 'test-secret-key';

        verifyInternalRequest(req, res, next);

        expect(next).toHaveBeenCalled();
        expect(res.statusCode).not.toBe(403);
    });

    it('should return 403 when internal secret is missing', () => {
        verifyInternalRequest(req, res, next);

        expect(res.statusCode).toBe(403);
        expect(next).not.toHaveBeenCalled();
        expect(JSON.parse(res._getData())).toEqual({ error: 'Forbidden: Unauthorized internal access.' });
    });

    it('should return 403 when internal secret is incorrect', () => {
        req.headers['x-internal-secret'] = 'wrong-secret';

        verifyInternalRequest(req, res, next);

        expect(res.statusCode).toBe(403);
        expect(next).not.toHaveBeenCalled();
        expect(JSON.parse(res._getData())).toEqual({ error: 'Forbidden: Unauthorized internal access.' });
    });

    it('should handle empty internal secret', () => {
        req.headers['x-internal-secret'] = '';

        verifyInternalRequest(req, res, next);

        expect(res.statusCode).toBe(403);
        expect(next).not.toHaveBeenCalled();
    });
});
