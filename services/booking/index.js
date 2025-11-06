require('dotenv').config();
const express = require('express');
const morgan = require('morgan');
const mongoose = require('mongoose');
const { connectQueue, onConnected } = require('./services/queue');
const verifyInternalRequest = require('./middlewares/verifyInternalRequest');
const bookingRoutes = require('./routes/bookingRoutes');

const app = express();
app.use(morgan('dev'));
app.use(express.json());

const startApiServer = async () => {
    try {
        await mongoose.connect(process.env.MONGO_URI);
        console.log('[API] ✓ API Server connected to MongoDB.');
        
        onConnected(() => {
            console.log('[API] ✓ RabbitMQ connection (re)established.');
        });

        // Start the RabbitMQ connection process
        console.log('[API] ... Attempting to connect to RabbitMQ...');
        await connectQueue();

        // The server will start listening immediately, but requests requiring
        // the queue will fail until the connection is established.
        // For a more robust setup, you could delay listening until the
        // 'connected' event, but this is simpler.

    } catch (error) {
        console.error('✗ API Server failed during initial setup.', error);
        process.exit(1);
    }
    
    // Health check endpoint - must be before auth middleware
    app.get('/health', (req, res) => res.status(200).json({ status: 'UP' }));
      
    app.use(verifyInternalRequest);
    app.use('/', bookingRoutes);
    
    const PORT = process.env.PORT || 5006;
    app.listen(PORT, () => console.log(`✓ Booking service API running on port ${PORT}`));
};

startApiServer();