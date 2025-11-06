require('dotenv').config();
const express = require('express');
const morgan = require('morgan');
const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);
const amqplib = require('amqplib');

// ====================================================================
// 1. SERVER & QUEUE SETUP
// ====================================================================
const app = express();
app.use(morgan('dev'));

let channel = null;
const confirmationQueue = process.env.PAYMENT_CONFIRMATION_QUEUE_NAME;

const connectQueue = async () => {
    try {
        const conn = await amqplib.connect(process.env.QUEUE_URL);
        channel = await conn.createChannel();
        await channel.assertQueue(confirmationQueue, { durable: true });
        console.log(`✓ Payment service connected to RabbitMQ. Queue: ${confirmationQueue}`);
    } catch (error) {
        console.error('✗ Failed to connect to RabbitMQ:', error);
        process.exit(1);
    }
};

// ====================================================================
// 2. WEBHOOK ENDPOINT (RAW BODY REQUIRED FOR STRIPE SIGNATURE)
// ====================================================================
app.post('/stripe-webhook', express.raw({ type: 'application/json' }), async (req, res) => {
    const sig = req.headers['stripe-signature'];
    const endpointSecret = process.env.STRIPE_WEBHOOK_SECRET;
    let event;

    try {
        event = stripe.webhooks.constructEvent(req.body, sig, endpointSecret);
    } catch (err) {
        console.error(`⚠️ Webhook signature verification failed:`, err.message);
        return res.status(400).send(`Webhook Error: ${err.message}`);
    }

    console.log(`[WEBHOOK] Received event: ${event.type}`);

    if (event.type === 'payment_intent.succeeded') {
        const paymentIntent = event.data.object;
        await handleSuccessfulPayment(paymentIntent);
    } 
    else if (event.type === 'payment_intent.payment_failed') {
        const paymentIntent = event.data.object;
        await handleFailedPayment(paymentIntent);
    }
    else if (event.type === 'payment_intent.canceled') {
        const paymentIntent = event.data.object;
        await handleFailedPayment(paymentIntent, 'PAYMENT_CANCELED');
    }
    else {
        console.log(`[WEBHOOK] Unhandled event type: ${event.type}`);
    }

    res.status(200).json({ received: true });
});

// ====================================================================
// 3. APPLY JSON MIDDLEWARE (AFTER WEBHOOK ROUTE)
// ====================================================================
app.use(express.json());

// ====================================================================
// 3.5 HEALTH CHECK (BEFORE SECURITY MIDDLEWARE)
// ====================================================================
app.get('/health', (req, res) => {
    res.status(200).json({ 
        status: 'UP',
        service: 'Stripe Payment Gateway',
        queueConnected: channel !== null,
    });
});

// ====================================================================
// 4. SECURITY MIDDLEWARE (SKIP FOR WEBHOOK)
// ====================================================================
app.use((req, res, next) => {
    if (req.path === '/stripe-webhook') {
        return next();
    }
    
    const secret = req.headers['x-internal-secret'];
    if (!secret || secret !== process.env.INTERNAL_API_SECRET) {
        return res.status(403).json({ error: 'Forbidden: Unauthorized internal access.' });
    }
    next();
});

// ====================================================================
// 5. CREATE PAYMENT INTENT (STRIPE API) - MODIFIED
// ====================================================================
/**
 * POST /create-intent
 * Creates a Stripe PaymentIntent and returns the client secret.
 */
app.post('/create-intent', async (req, res) => { // CHANGED: Endpoint path
    const { bookingId, amount, currency = 'inr' } = req.body; // CHANGED: Expect 'bookingId'

    if (!bookingId || !amount) { // CHANGED: Validate 'bookingId'
        return res.status(400).json({ error: 'Missing bookingId or amount' });
    }

    try {
        const amountInPaise = Math.round(amount * 100);

        console.log(`[PAYMENT-SVC] Creating payment intent for booking ${bookingId}, amount: ₹${amount}`); // CHANGED: Log message

        const paymentIntent = await stripe.paymentIntents.create({
            amount: amountInPaise,
            currency: currency,
            automatic_payment_methods: {
                enabled: true,
                allow_redirects: 'never',
            },
            metadata: {
                reservationId: bookingId, // Keep 'reservationId' for Stripe metadata, but pass the value of bookingId
            },
        });

        console.log(`[PAYMENT-SVC] ✓ Created Stripe PaymentIntent: ${paymentIntent.id}`);

        res.status(200).json({
            clientSecret: paymentIntent.client_secret,
            paymentIntentId: paymentIntent.id,
        });
    } catch (err) {
        console.error('[PAYMENT-SVC] ✗ Stripe API Error:', err.message);
        res.status(500).json({ 
            error: 'Failed to create payment intent',
            details: err.message 
        });
    }
});


app.post('/process-refund', async (req, res) => {
    const { paymentIntentId, amount, bookingId } = req.body;

    if (!paymentIntentId || amount === undefined) {
        return res.status(400).json({ error: 'Missing paymentIntentId or refund amount' });
    }

    if (amount <= 0) {
        console.log(`[PAYMENT-SVC] No refund required for booking ${bookingId}. Amount is ${amount}.`);
        return res.status(200).json({ message: 'No refund required.' });
    }

    try {
        const amountInPaise = Math.round(amount * 100);
        console.log(`[PAYMENT-SVC] Processing refund for booking ${bookingId}. Amount: ₹${amount}, PI: ${paymentIntentId}`);

        const refund = await stripe.refunds.create({
            payment_intent: paymentIntentId,
            amount: amountInPaise,
            reason: 'requested_by_customer',
            metadata: {
                bookingId: bookingId,
            }
        });

        console.log(`[PAYMENT-SVC] ✓ Refund processed successfully. Refund ID: ${refund.id}`);
        res.status(200).json({
            message: 'Refund processed successfully.',
            refundId: refund.id,
            status: refund.status
        });
    } catch (err) {
        console.error(`[PAYMENT-SVC] ✗ Stripe Refund API Error for PI ${paymentIntentId}:`, err.message);
        res.status(500).json({
            error: 'Failed to process refund',
            details: err.message
        });
    }
});



// ====================================================================
// 6. WEBHOOK EVENT HANDLERS
// ====================================================================
async function handleSuccessfulPayment(paymentIntent) {
    const reservationId = paymentIntent.metadata?.reservationId;

    if (!reservationId) {
        console.error('[WEBHOOK] ⚠️ CRITICAL: Payment succeeded but no reservationId in metadata!');
        console.error(`[WEBHOOK] PaymentIntent ID: ${paymentIntent.id}`);
        return;
    }

    console.log(`[WEBHOOK] ✅ Payment succeeded for booking ${reservationId}`);
    console.log(`[WEBHOOK] Amount: ₹${paymentIntent.amount / 100}, PaymentIntent: ${paymentIntent.id}`);

    const confirmationPayload = {
        bookingId: reservationId, // This is correct, as your worker expects 'bookingId'
        status: 'SUCCESS',
        timestamp: new Date().toISOString(),
        paymentIntentId: paymentIntent.id,
        amount: paymentIntent.amount / 100,
    };

    try {
        channel.sendToQueue(
            confirmationQueue,
            Buffer.from(JSON.stringify(confirmationPayload)),
            { persistent: true }
        );
        console.log(`[WEBHOOK] 📤 SUCCESS confirmation sent to queue for booking ${reservationId}`);
    } catch (error) {
        console.error('[WEBHOOK] ❌ CRITICAL: Failed to send confirmation to queue:', error);
    }
}

async function handleFailedPayment(paymentIntent, reason = 'PAYMENT_FAILED') {
    const reservationId = paymentIntent.metadata?.reservationId;

    if (!reservationId) {
        console.error('[WEBHOOK] ⚠️ Payment failed but no reservationId in metadata!');
        return;
    }

    console.log(`[WEBHOOK] ❌ Payment failed for booking ${reservationId}`);
    console.log(`[WEBHOOK] Reason: ${reason}, PaymentIntent: ${paymentIntent.id}`);

    const confirmationPayload = {
        bookingId: reservationId,
        status: 'FAILED',
        timestamp: new Date().toISOString(),
        paymentIntentId: paymentIntent.id,
        failureReason: reason,
    };

    try {
        channel.sendToQueue(
            confirmationQueue,
            Buffer.from(JSON.stringify(confirmationPayload)),
            { persistent: true }
        );
        console.log(`[WEBHOOK] 📤 FAILURE notification sent to queue for booking ${reservationId}`);
    } catch (error) {
        console.error('[WEBHOOK] ❌ Failed to send failure notification to queue:', error);
    }
}

// ====================================================================
// 7. UTILITY ENDPOINTS
// ====================================================================
app.get('/payment-intent/:id', async (req, res) => {
    try {
        const paymentIntent = await stripe.paymentIntents.retrieve(req.params.id);
        res.status(200).json({
            id: paymentIntent.id,
            amount: paymentIntent.amount / 100,
            currency: paymentIntent.currency,
            status: paymentIntent.status,
            metadata: paymentIntent.metadata,
            clientSecret: paymentIntent.client_secret, // <-- ADD THIS LINE
        });
    } catch (err) {
        console.error('[PAYMENT-SVC] Error retrieving payment intent:', err.message);
        res.status(404).json({ error: 'Payment intent not found' });
    }
});

// ====================================================================
// 8. START SERVER
// ====================================================================
const PORT = process.env.PORT || 5007;

const startServer = async () => {
    try {
        await connectQueue();
        app.listen(PORT, () => {
            console.log(`✓ Stripe Payment Service running on port ${PORT}`);
            console.log(`✓ Using Stripe API (${process.env.STRIPE_SECRET_KEY ? 'Test Mode' : 'NOT CONFIGURED'})`);
            console.log(`✓ Webhook endpoint: POST /stripe-webhook`);
            console.log(`✓ Create payment: POST /create-intent`); // CHANGED: Startup log
        });
    } catch (error) {
        console.error('✗ Failed to start payment service:', error);
        process.exit(1);
    }
};

startServer();