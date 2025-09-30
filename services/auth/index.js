// auth-service/index.js
require('dotenv').config({ path: __dirname + '/../../envs/auth.env' });
const express = require('express');
const cookieParser = require('cookie-parser'); // 1. IMPORT cookie-parser
const cors = require('cors');
const connectDB = require('./config/db.js');
const authRoutes = require('./routes/authRoutes.js');

const app = express();

// --- Core Middlewares ---
app.use(express.json());
app.use(cookieParser()); // 2. USE the cookie-parser middleware HERE

app.use(cors({
    origin: 'http://localhost:5173', // Your React app's URL
    credentials: true
}));

// --- Database Connection ---
connectDB();

// --- Routes ---
app.use('/', authRoutes);

// --- Server ---
const PORT = process.env.PORT || 5001;
app.listen(PORT, () => console.log(`Auth service listening on port ${PORT}`));