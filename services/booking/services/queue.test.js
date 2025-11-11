// services/queue.test.js - Unit tests for RabbitMQ queue service

const amqplib = require('amqplib');

// Mock amqplib FIRST before requiring the module
jest.mock('amqplib');

// Mock process.exit
const mockExit = jest.spyOn(process, 'exit').mockImplementation(() => {});

const { connectQueue, sendToQueue } = require('./queue');

describe('Queue Service', () => {
    let mockChannel;
    let mockConnection;

    beforeEach(() => {
        jest.clearAllMocks();
        jest.useFakeTimers();
        mockExit.mockClear();
        
        // Set environment variable
        process.env.QUEUE_URL = 'amqp://localhost';

        // Create mock channel
        mockChannel = {
            assertQueue: jest.fn().mockResolvedValue({}),
            sendToQueue: jest.fn().mockReturnValue(true),
            consume: jest.fn().mockResolvedValue({}),
            ack: jest.fn(),
            nack: jest.fn(),
        };

        // Create mock connection
        mockConnection = {
            createChannel: jest.fn().mockResolvedValue(mockChannel),
            on: jest.fn(),
        };

        // Mock amqplib.connect
        amqplib.connect = jest.fn().mockResolvedValue(mockConnection);
    });

    afterEach(() => {
        jest.useRealTimers();
    });

    describe('connectQueue', () => {
        beforeEach(() => {
            // Set required environment variables
            process.env.BOOKING_QUEUE_NAME = 'booking-queue';
            process.env.PAYMENT_CONFIRMATION_QUEUE_NAME = 'payment-queue';
            process.env.SEAT_RELEASE_QUEUE_NAME = 'seat-release-queue';
        });

        it('should successfully connect to RabbitMQ and assert queues', async () => {
            connectQueue();

            // Wait for async connection to complete
            await jest.advanceTimersByTimeAsync(100);

            expect(amqplib.connect).toHaveBeenCalledWith(process.env.QUEUE_URL);
            expect(mockConnection.createChannel).toHaveBeenCalled();
            expect(mockChannel.assertQueue).toHaveBeenCalledTimes(3);
        });

        it('should retry connection on failure', async () => {
            // First call fails, second succeeds
            amqplib.connect
                .mockRejectedValueOnce(new Error('Connection failed'))
                .mockResolvedValueOnce(mockConnection);

            connectQueue();

            // Fast-forward time to trigger retry
            await jest.advanceTimersByTimeAsync(2000);

            expect(amqplib.connect).toHaveBeenCalledTimes(2);
        });

        it('should exit process if QUEUE_URL is not set', () => {
            delete process.env.QUEUE_URL;

            connectQueue();

            expect(mockExit).toHaveBeenCalledWith(1);
        });

        it('should exit process if queue names are not configured', () => {
            delete process.env.BOOKING_QUEUE_NAME;

            connectQueue();

            expect(mockExit).toHaveBeenCalledWith(1);
        });
    });

    describe('sendToQueue', () => {
        beforeEach(() => {
            // Manually set channel for testing since connectQueue is async
            const { getChannel } = require('./queue');
            // We need to simulate connected state
            process.env.BOOKING_QUEUE_NAME = 'booking-queue';
            process.env.PAYMENT_CONFIRMATION_QUEUE_NAME = 'payment-queue';
            process.env.SEAT_RELEASE_QUEUE_NAME = 'seat-release-queue';
        });

        it('should successfully send message to queue', async () => {
            // Simulate connection by calling connectQueue and waiting
            connectQueue();
            await jest.advanceTimersByTimeAsync(100);

            const queueName = 'test-queue';
            const message = { id: '123', data: 'test' };

            await sendToQueue(queueName, message);

            expect(mockChannel.sendToQueue).toHaveBeenCalledWith(
                queueName,
                expect.any(Buffer),
                { persistent: true }
            );

            const sentBuffer = mockChannel.sendToQueue.mock.calls[0][1];
            expect(JSON.parse(sentBuffer.toString())).toEqual(message);
        });

        it('should throw error when channel is not available', () => {
            // Reset modules to get a fresh instance without connection
            jest.resetModules();
            jest.mock('amqplib'); // Re-mock after reset
            const { sendToQueue: freshSendToQueue } = require('./queue');
            
            expect(() => freshSendToQueue('test-queue', { data: 'test' }))
                .toThrow('Queue channel is not available');
        });

        it('should throw error when queue name is not provided', async () => {
            connectQueue();
            await jest.advanceTimersByTimeAsync(100);

            expect(() => sendToQueue('', { data: 'test' }))
                .toThrow('Queue name is required');
        });
    });

    // Note: consumeQueue and waitForConnection are not exported from queue.js
    // These tests are commented out as the functions don't exist in the implementation
    /*
    describe('consumeQueue', () => {
        beforeEach(async () => {
            await connectQueue(process.env.QUEUE_URL, ['test-queue']);
        });

        it('should consume messages from queue', async () => {
            const queueName = 'test-queue';
            const callback = jest.fn().mockResolvedValue(undefined);

            await consumeQueue(queueName, callback);

            expect(mockChannel.consume).toHaveBeenCalledWith(
                queueName,
                expect.any(Function),
                { noAck: false }
            );
        });

        it('should call callback with parsed message and ack on success', async () => {
            const queueName = 'test-queue';
            const callback = jest.fn().mockResolvedValue(undefined);
            const message = { id: '123', data: 'test' };

            await consumeQueue(queueName, callback);

            // Get the consume handler
            const consumeHandler = mockChannel.consume.mock.calls[0][1];

            // Simulate receiving a message
            const mockMsg = {
                content: Buffer.from(JSON.stringify(message))
            };

            await consumeHandler(mockMsg);

            expect(callback).toHaveBeenCalledWith(message);
            expect(mockChannel.ack).toHaveBeenCalledWith(mockMsg);
        });

        it('should nack message on callback error', async () => {
            const queueName = 'test-queue';
            const callback = jest.fn().mockRejectedValue(new Error('Processing failed'));

            await consumeQueue(queueName, callback);

            const consumeHandler = mockChannel.consume.mock.calls[0][1];
            const mockMsg = {
                content: Buffer.from(JSON.stringify({ id: '123' }))
            };

            await consumeHandler(mockMsg);

            expect(mockChannel.nack).toHaveBeenCalledWith(mockMsg, false, true);
        });
    });

    describe('waitForConnection', () => {
        it('should resolve immediately if already connected', async () => {
            await connectQueue(process.env.QUEUE_URL, ['test-queue']);

            const result = await waitForConnection();
            expect(result).toBeUndefined();
        });

        it('should wait for connection event', async () => {
            const waitPromise = waitForConnection();
            
            // Connection hasn't happened yet, so promise should be pending
            await connectQueue(process.env.QUEUE_URL, ['test-queue']);

            await waitPromise;
            expect(true).toBe(true); // Successfully waited
        });
    });
    */

    afterAll(() => {
        mockExit.mockRestore();
    });
});
