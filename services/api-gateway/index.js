import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.resolve(__dirname, '../../envs/api-gateway.env') });
import express from 'express';
import { createProxyMiddleware } from 'http-proxy-middleware';
import cors from 'cors';
import rateLimit from 'express-rate-limit';
import morgan from 'morgan';
import validateAndPassUserInfo from './middlewares/jwt-validator.js';

const app = express();


// app.use(cors({ origin: 'http://localhost:5173', credentials: true }));
const allowedOrigins = [
    'http://localhost:5173', // web-provider
    'http://localhost:3000'  // web-buyer
];

app.use(cors({ 
    origin: allowedOrigins,
    credentials: true 
}));
app.use(morgan('dev'));
// const limiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 100, standardHeaders: true, legacyHeaders: false });
// app.use(limiter);

// Centralized Authentication Check - runs before any proxying.
app.use(validateAndPassUserInfo);

const serviceTargets = {
    // '/api/auth': process.env.AUTH_URL || 'http://localhost:5001',
    // '/api/provider': process.env.PROVIDER_URL || 'http://localhost:5004',
    // '/api/search': process.env.SEARCH_URL || 'http://localhost:5005',
    // '/api/pricing': process.env.PRICING_URL || 'http://localhost:5010',
    '/api/auth': 'http://localhost:5001',
    '/api/provider': 'http://localhost:5004',
    '/api/search': 'http://localhost:5005',
    '/api/pricing': 'http://localhost:5010',
    '/api/booking': 'http://localhost:5006',
    '/api/agent': 'http://localhost:5020',
    '/api/user': 'http://localhost:5008',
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

app.get('/health', (req, res) => res.status(200).json({ status: 'UP' }));
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`API Gateway running on port ${PORT}`));