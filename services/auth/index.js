require('dotenv').config({ path: __dirname + '/../../envs/auth.env' });
const express = require('express');
const cookieParser = require('cookie-parser');
const cors = require('cors');
const verifyInternalRequest = require('./middlewares/verifyInternalRequest.js');
const connectDB = require('./config/db.js');
const authRoutes = require('./routes/authRoutes.js');

const app = express();

// --- Core Middlewares ---
const allowedOrigins = [
    'http://localhost:5173', // web-provider
    'http://localhost:3000'  // web-buyer
];

app.use(cors({ 
    origin: allowedOrigins,
    credentials: true 
}));
app.use(express.json());
app.use(cookieParser());

// --- Database Connection ---
connectDB();

// --- Primary Security Layer ---
// Apply the internal request verification to ALL routes that are handled by the authRoutes router.
// This is much cleaner than listing them all out.
app.use('/', verifyInternalRequest, authRoutes);

// --- Standalone Health Check ---
// The health check should NOT have the internal security middleware.
// We define it separately so it can be accessed by monitoring tools.
app.get('/health', (req, res) => res.status(200).json({ status: 'UP' }));

// --- Server ---
const PORT = process.env.PORT || 5001;
app.listen(PORT, () => console.log(`Auth service listening on port ${PORT}`));