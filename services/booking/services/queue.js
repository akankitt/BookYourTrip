const amqplib = require('amqplib');

let channel = null;
const bookingQueue = process.env.BOOKING_QUEUE_NAME;
const paymentQueue = process.env.PAYMENT_CONFIRMATION_QUEUE_NAME;

const connectQueue = async () => {
    try {
        const conn = await amqplib.connect(process.env.QUEUE_URL);
        channel = await conn.createChannel();
        await channel.assertQueue(bookingQueue, { durable: true });
        await channel.assertQueue(paymentQueue, { durable: true });
        console.log(`✓ Connected to RabbitMQ. Queues asserted: ${bookingQueue}, ${paymentQueue}`);
    } catch (error) {
        console.error('✗ CRITICAL: Failed to connect to RabbitMQ.', error);
        process.exit(1);
    }
};

const sendToQueue = (queueName, jobData) => {
    if (!channel) {
        throw new Error("Queue channel is not available. Connection to RabbitMQ may have failed.");
    }
    channel.sendToQueue(queueName, Buffer.from(JSON.stringify(jobData)), { persistent: true });
};

module.exports = { connectQueue, sendToQueue, getChannel: () => channel };