// services/queue.js

const amqplib = require('amqplib');
const EventEmitter = require('events');

const connectionEmitter = new EventEmitter();
let channel = null;
let connection = null;
let isConnecting = false;
const MAX_RETRY_DELAY = 30000; // 30 seconds

const connectWithRetry = async (url, queues) => {
    if (isConnecting) return;
    isConnecting = true;
    let attempt = 0;

    while (true) {
        try {
            // Add connection options for better reliability
            const connectionOptions = {
                heartbeat: 60,
                timeout: 30000,
            };
            
            connection = await amqplib.connect(url, connectionOptions);
            channel = await connection.createChannel();

            for (const queue of queues) {
                await channel.assertQueue(queue, { durable: true });
            }
            
            console.log(`✓ Connected to RabbitMQ. Queues asserted: ${queues.join(', ')}`);

            connection.on('error', (err) => {
                console.error('✗ RabbitMQ connection error:', err.message);
                isConnecting = false;
            });

            connection.on('close', () => {
                console.error('✗ RabbitMQ connection closed. Attempting to reconnect...');
                channel = null;
                connection = null;
                isConnecting = false;
                setTimeout(() => connectWithRetry(url, queues), 5000);
            });
            
            connectionEmitter.emit('connected'); // Notify listeners
            return;

        } catch (error) {
            isConnecting = false;
            const delay = Math.min(1000 * Math.pow(2, attempt), MAX_RETRY_DELAY);
            console.error(`✗ Failed to connect to RabbitMQ (attempt ${++attempt}): ${error.message}`);
            console.error(`   Retrying in ${delay / 1000}s...`);
            await new Promise(resolve => setTimeout(resolve, delay));
            isConnecting = false; // Reset before retry
        }
    }
};


const connectQueue = async () => {
    const bookingQueue = process.env.BOOKING_QUEUE_NAME;
    const paymentQueue = process.env.PAYMENT_CONFIRMATION_QUEUE_NAME;
    const seatReleaseQueue = process.env.SEAT_RELEASE_QUEUE_NAME;
    const queueUrl = process.env.QUEUE_URL;

    if (!queueUrl) {
        console.error('✗ QUEUE_URL environment variable is not configured. Cannot connect to RabbitMQ.');
        process.exit(1);
    }

    const queues = [bookingQueue, paymentQueue, seatReleaseQueue].filter(Boolean);
    if (queues.length < 3) {
        console.error('✗ Queue names are not fully configured. Set BOOKING_QUEUE_NAME, PAYMENT_CONFIRMATION_QUEUE_NAME, and SEAT_RELEASE_QUEUE_NAME.');
        process.exit(1);
    }

    // Start connection process but don't wait for it to complete here
    connectWithRetry(queueUrl, queues);
};

const sendToQueue = (queueName, jobData) => {
    if (!channel) {
        throw new Error('Queue channel is not available. Connection to RabbitMQ may have failed.');
    }

    if (!queueName) {
        throw new Error('Queue name is required to publish a message.');
    }

    const payloadBuffer = Buffer.from(JSON.stringify(jobData ?? {}));
    const published = channel.sendToQueue(queueName, payloadBuffer, { persistent: true });

    if (!published) {
        console.warn(`[QUEUE] Backpressure detected while sending to ${queueName}. Message buffered.`);
    }
};

module.exports = {
    connectQueue,
    sendToQueue,
    getChannel: () => channel,
    onConnected: (listener) => connectionEmitter.on('connected', listener),
};