require('dotenv').config({ path: __dirname + '/../../envs/auth.env' });
const express = require('express');
const cookieParser = require('cookie-parser');
const connectDB = require('./config/db.js');
const authRoutes = require('./routes/authRoutes.js');

const app = express();

// --- Core Middlewares ---
app.use(express.json()); // Body parser for JSON
app.use(cookieParser()); // Middleware to parse cookies from the request headers

// --- Database Connection ---
connectDB();

// --- Routes ---
// All authentication routes will be prefixed with /api/auth
app.use('/', authRoutes);

// --- Server ---
const PORT = process.env.PORT || 5001;
app.listen(PORT, () => console.log(`Auth service listening on port ${PORT}`));

