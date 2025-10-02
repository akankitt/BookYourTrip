require('dotenv').config({ path: __dirname + '/../../envs/booking.env' });
const express = require('express');
const morgan = require('morgan');
const mongoose = require('mongoose');
const { connectQueue } = require('./services/queue');
const verifyInternalRequest = require('./middlewares/verifyInternalRequest');
const bookingRoutes = require('./routes/bookingRoutes');
const cleanupJob = require('./jobs/cleanupJob');

const app = express();
app.use(morgan('dev'));
app.use(express.json());

const startApiServer = async () => {
    // --- THIS IS THE FIX ---
    // The API server establishes its own, independent connection to the database.
    try {
        await mongoose.connect(process.env.MONGO_URI);
        console.log('✓ API Server connected to MongoDB.');
        await connectQueue();
    } catch (error) {
        console.error('✗ API Server failed to connect to DB or Queue.', error);
        process.exit(1);
    }
    
    cleanupJob.start();
    app.use(verifyInternalRequest);
    app.use('/', bookingRoutes);
    app.get('/health', (req, res) => res.status(200).json({ status: 'UP' }));
    
    const PORT = process.env.PORT || 5006;
    app.listen(PORT, () => console.log(`✓ Booking service API running on port ${PORT}`));
};

startApiServer();