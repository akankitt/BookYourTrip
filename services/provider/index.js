require('dotenv').config({ path: __dirname + '/../../envs/provider.env' });
const express = require('express');
const morgan = require('morgan');
const verifyInternalRequest = require('./middlewares/verifyInternalRequest.js');
const connectDB = require('./config/db.js');
const trainRoutes = require('./routes/trainRoutes.js');
const scheduleRoutes = require('./routes/scheduleRoutes.js');
const scheduleCleanupJob = require('./jobs/scheduleCleanupJob.js'); // <-- 1. Import the job

const app = express();
app.use(morgan('dev'));
app.use(express.json());

// --- Database Connection ---
connectDB().then(() => {
    // --- 2. Start the scheduled job AFTER the database is connected ---
    scheduleCleanupJob.start();
});

// --- Security and Routes ---
app.use(verifyInternalRequest);
app.use('/', trainRoutes);
app.use('/schedules', scheduleRoutes);

// --- Health Check ---
app.get('/health', (req, res) => res.status(200).json({ status: 'UP' }));

// --- Server ---
const PORT = process.env.PORT || 5004;
app.listen(PORT, () => console.log(`Provider service running on port ${PORT}`));