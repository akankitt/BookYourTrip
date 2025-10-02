const amqplib = require('amqplib');

let channel = null;

const connectQueue = async () => {
    const bookingQueue = process.env.BOOKING_QUEUE_NAME;
    const paymentQueue = process.env.PAYMENT_CONFIRMATION_QUEUE_NAME;
    const queueUrl = process.env.QUEUE_URL;

    if (!queueUrl) {
        throw new Error('QUEUE_URL environment variable is not configured.');
    }

    if (!bookingQueue || !paymentQueue) {
        throw new Error('Queue names are not configured. Set BOOKING_QUEUE_NAME and PAYMENT_CONFIRMATION_QUEUE_NAME.');
    }

    try {
        const conn = await amqplib.connect(queueUrl);
        channel = await conn.createChannel();
        await channel.assertQueue(bookingQueue, { durable: true });
        await channel.assertQueue(paymentQueue, { durable: true });
        console.log(`✓ Connected to RabbitMQ. Queues asserted: ${bookingQueue}, ${paymentQueue}`);

        conn.on('error', (err) => {
            console.error('✗ RabbitMQ connection error:', err);
        });

        conn.on('close', () => {
            console.error('✗ RabbitMQ connection closed unexpectedly.');
        });
    } catch (error) {
        console.error('✗ CRITICAL: Failed to connect to RabbitMQ.', error);
        process.exit(1);
    }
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

module.exports = { connectQueue, sendToQueue, getChannel: () => channel };