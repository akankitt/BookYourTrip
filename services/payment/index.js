require('dotenv').config({ path: __dirname + '/../../envs/payment.env' });
const express = require('express');
const morgan = require('morgan');
const amqplib = require('amqplib');

// ====================================================================
// 1. SERVER & QUEUE SETUP
// ====================================================================
const app = express();
app.use(morgan('dev'));
app.use(express.json());

let channel = null; // A global channel for RabbitMQ
const confirmationQueue = process.env.PAYMENT_CONFIRMATION_QUEUE_NAME;

const connectQueue = async () => {
    try {
        const conn = await amqplib.connect(process.env.QUEUE_URL);
        channel = await conn.createChannel();
        await channel.assertQueue(confirmationQueue, { durable: true });
        console.log(`✓ Payment service connected to RabbitMQ. Ready to send confirmations to queue: ${confirmationQueue}`);
    } catch (error) {
        console.error('✗ Failed to connect to RabbitMQ:', error);
        process.exit(1);
    }
};

// ====================================================================
// 2. SECURITY MIDDLEWARE
// ====================================================================
app.use((req, res, next) => {
    const secret = req.headers['x-internal-secret'];
    if (!secret || secret !== process.env.INTERNAL_API_SECRET) {
        return res.status(403).json({ error: 'Forbidden: Unauthorized internal access.' });
    }
    next();
});

// ====================================================================
// 3. THE DUMMY PAYMENT CONTROLLER & ROUTE
// ====================================================================
app.post('/create-intent', (req, res) => {
    const { bookingId, amount } = req.body;

    if (!bookingId || !amount) {
        return res.status(400).json({ error: 'Missing bookingId or amount.' });
    }

    console.log(`[PAYMENT-SVC] Received payment intent for booking ${bookingId} for amount ${amount}.`);
    console.log(`[PAYMENT-SVC] Simulating payment processing... will confirm in 15 seconds.`);

    // --- The Asynchronous Simulation ---
    // We use setTimeout to simulate the delay of a real payment gateway.
    setTimeout(() => {
        const confirmationPayload = {
            bookingId: bookingId,
            status: 'SUCCESS',
            timestamp: new Date().toISOString()
        };
        
        // After the delay, send a success message to the confirmation queue.
        channel.sendToQueue(confirmationQueue, Buffer.from(JSON.stringify(confirmationPayload)), { persistent: true });
        console.log(`[PAYMENT-SVC] ✅ Payment for booking ${bookingId} CONFIRMED and sent to queue.`);
        
    }, 15000); // 15-second delay

    // --- The Immediate Response ---
    // Immediately respond to the booking-service, just like a real payment gateway would.
    res.status(201).json({
        message: 'Payment intent created successfully.',
        paymentIntentId: `pi_${bookingId}_${Date.now()}`,
        // This is what the frontend would use to initialize the payment form.
        clientSecret: `dummy_client_secret_${bookingId}`
    });
});

app.get('/health', (req, res) => res.status(200).json({ status: 'UP' }));

// ====================================================================
// 4. START SERVER
// ====================================================================
const PORT = process.env.PORT || 5007;

// We wrap the server start in a function to ensure the queue connects first.
const startServer = async () => {
    await connectQueue();
    app.listen(PORT, () => console.log(`✓ Dummy Payment service running on port ${PORT}`));
};

startServer();