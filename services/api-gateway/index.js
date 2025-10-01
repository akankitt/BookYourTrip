import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.resolve(__dirname, '../../envs/api-gateway.env') });

import express, { json } from 'express';
import { createProxyMiddleware, responseInterceptor } from 'http-proxy-middleware';
import cors from 'cors';
import rateLimit from 'express-rate-limit';
import morgan from 'morgan';

const app = express();

// --- Core Middlewares ---
app.use(cors({
    origin: 'http://localhost:5173', // Or your specific front-end origin
    credentials: true
}));
app.use(morgan('dev'));

const limiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 100000000000, //change to 100 for prod
    standardHeaders: true,
    legacyHeaders: false,
    message: 'Too many requests from this IP, please try again after 15 minutes'
});
app.use(limiter);

// --- Proxy Configuration ---
const serviceTargets = {
    // '/api/auth': process.env.AUTH_URL || 'http://localhost:5001',
    // '/api/provider': process.env.PROVIDER_URL || 'http://localhost:5004',
    // '/api/pricing': process.env.PRICING_URL || 'http://localhost:5010',
    '/api/auth': 'http://localhost:5001',
    '/api/provider': 'http://localhost:5004',
    '/api/pricing': 'http://localhost:5010',
};

// --- Dynamic Proxy Setup ---
for (const prefix in serviceTargets) {
    const target = serviceTargets[prefix];
    app.use(prefix, createProxyMiddleware({
        target: target,
        changeOrigin: true,
        pathRewrite: {
            [`^${prefix}`]: '',
        },
        on: {
            proxyReq: (proxyReq, req, res) => {
                console.log(`[Gateway] Routing request for ${req.method} ${req.originalUrl} to ${target}${proxyReq.path}`);
            },
            proxyRes: (proxyRes, req, res) => {
                console.log(`[Gateway] Received response from ${target}${req.originalUrl} - Status: ${proxyRes.statusCode}`);
            }
        },
        logLevel: 'debug'
    }));
}

// --- Health Check & Server ---
app.get('/health', (req, res) => res.status(200).json({ status: 'UP', message: 'Gateway is healthy' }));

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`API Gateway running on port ${PORT}`));