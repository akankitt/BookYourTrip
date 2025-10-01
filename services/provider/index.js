require('dotenv').config({ path: __dirname + '/../../envs/provider.env' });
const express = require('express');
const morgan = require('morgan');
const verifyInternalRequest = require('./middlewares/verifyInternalRequest.js');
const connectDB = require('./config/db.js');
const trainRoutes = require('./routes/trainRoutes.js');
const scheduleRoutes = require('./routes/scheduleRoutes.js');

const app = express();
app.use(morgan('dev'));
app.use(express.json());
connectDB();

// Primary Security Layer: Runs on ALL requests to this service.
app.use(verifyInternalRequest);

// Routes
app.use('/', trainRoutes);
app.use('/schedules', scheduleRoutes);

// Health Check
app.get('/health', (req, res) => res.status(200).json({ status: 'UP' }));

const PORT = process.env.PORT || 5004;
app.listen(PORT, () => console.log(`Provider service running on port ${PORT}`));