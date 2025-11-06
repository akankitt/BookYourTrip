import dotenv from 'dotenv';
dotenv.config();

import express from 'express';
import { createProxyMiddleware } from 'http-proxy-middleware';
import cors from 'cors';
import rateLimit from 'express-rate-limit';
import morgan from 'morgan';
import validateAndPassUserInfo from './middlewares/jwt-validator.js';

const app = express();


// CORS configuration - allow both development and production ports
const allowedOrigins = [
    'http://localhost:5173', // web-provider (dev)
    'http://localhost:3000',  // web-buyer (dev)
    'http://localhost:8080',  // web-buyer (docker)
    'http://localhost:8081'   // web-provider (docker)
];

app.use(cors({ 
    origin: allowedOrigins,
    credentials: true 
}));
app.use(morgan('dev'));
// const limiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 100, standardHeaders: true, legacyHeaders: false });
// app.use(limiter);

// Health check endpoint - before authentication middleware
app.get('/health', (req, res) => res.status(200).json({ status: 'UP' }));

// Centralized Authentication Check - runs before any proxying.
app.use(validateAndPassUserInfo);

const serviceTargets = {
    '/api/auth': process.env.AUTH_URL || 'http://localhost:5001',
    '/api/provider': process.env.PROVIDER_URL || 'http://localhost:5004',
    '/api/search': process.env.SEARCH_URL || 'http://localhost:5005',
    '/api/pricing': process.env.PRICING_URL || 'http://localhost:5010',
    '/api/booking': process.env.BOOKING_URL || 'http://localhost:5006',
    '/api/payment': process.env.PAYMENT_URL || 'http://localhost:5007',
    '/api/agent': process.env.AGENT_URL || 'http://localhost:5020',
    '/api/user': process.env.USER_URL || 'http://localhost:5008',
};

for (const prefix in serviceTargets) {
    const target = serviceTargets[prefix];
    app.use(prefix, createProxyMiddleware({
        target,
        changeOrigin: true,
        pathRewrite: { [`^${prefix}`]: '' },
        logLevel: 'info',
        on: {
            proxyReq: (proxyReq, req, res) => {
                // Add the internal secret to every forwarded request.
                proxyReq.setHeader('x-internal-secret', process.env.INTERNAL_API_SECRET);
                
                // Forward the x-user-info header if it exists (set by JWT middleware)
                if (req.headers['x-user-info']) {
                    proxyReq.setHeader('x-user-info', req.headers['x-user-info']);
                }
                
                console.log(`[GATEWAY] --> Request [${req.method}] ${req.originalUrl} to ${target}`);
            },
            proxyRes: (proxyRes, req, res) => {
                console.log(`[GATEWAY] <-- Response [${proxyRes.statusCode}] from ${target}${req.originalUrl}`);
            },
            error: (err, req, res) => {
                console.error(`[GATEWAY] Proxy Error: ${err.message}`);
                res.status(502).json({ error: 'Bad Gateway' });
            }
        }
    }));
}

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`API Gateway running on port ${PORT}`));