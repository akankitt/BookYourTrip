// listener.js (Updated)

require('dotenv').config({ path: __dirname + '/../../envs/booking.env' });
const mongoose = require('mongoose');
const { connectQueue, sendToQueue, onConnected } = require('./services/queue');
const Booking = require('./models/bookingModel');

let changeStream;

const watchBookings = () => {
    // If the stream already exists, close it before creating a new one.
    if (changeStream) {
        console.log('[LISTENER] Re-initializing change stream...');
        changeStream.close();
    }

    const seatReleaseQueue = process.env.SEAT_RELEASE_QUEUE_NAME;
    if (!seatReleaseQueue) {
        console.error('[LISTENER] ✗ SEAT_RELEASE_QUEUE_NAME is not configured.');
        return;
    }

    const pipeline = [
        { $match: { operationType: 'delete' } }
    ];

    console.log('[LISTENER] ... Starting Change Stream listener for all booking deletions ...');
    changeStream = Booking.watch(pipeline, { fullDocumentBeforeChange: 'whenAvailable' });

    changeStream.on('change', (change) => {
        const deletedBooking = change.fullDocumentBeforeChange;

        if (!deletedBooking) {
            console.error('[LISTENER] ✗ Change event is missing the full document before change. Cannot process.');
            return;
        }

        console.log(`[LISTENER] Detected deletion for booking ${deletedBooking._id} with status '${deletedBooking.status}'.`);

        if (deletedBooking.status === 'RESERVED') {
            const jobData = {
                bookingId: deletedBooking._id,
                scheduleId: deletedBooking.scheduleId,
                coachId: deletedBooking.coachId,
                numberOfSeats: deletedBooking.numberOfSeats,
                fromIndex: deletedBooking.fromIndex,
                toIndex: deletedBooking.toIndex,
            };

            try {
                sendToQueue(seatReleaseQueue, jobData);
                console.log(`[LISTENER] ✓ Status was 'RESERVED'. Sent job to queue '${seatReleaseQueue}' to release seats.`);
            } catch (error) {
                console.error(`[LISTENER] ✗ Failed to send seat release job for booking ${deletedBooking._id}.`, error.message);
            }
        } else {
            console.log(`[LISTENER] Ignoring deletion because status was not 'RESERVED'. No action taken.`);
        }
    });

    changeStream.on('error', (error) => {
        console.error('✗ MongoDB Change Stream Error:', error);
        // The stream will attempt to resume, but critical errors might require a restart.
    });

    changeStream.on('close', () => {
        console.log('[LISTENER] MongoDB Change Stream closed.');
    });
};

const startListener = async () => {
    try {
        await mongoose.connect(process.env.MONGO_URI);
        console.log('[LISTENER] ✓ Listener connected to MongoDB.');

        // Re-initialize the change stream whenever RabbitMQ connects/reconnects
        onConnected(() => {
            console.log('[LISTENER] ✓ RabbitMQ connection (re)established.');
            watchBookings();
        });

        // Initial connection attempt
        console.log('[LISTENER] ... Attempting to connect to RabbitMQ...');
        await connectQueue();

    } catch (error) {
        console.error('[LISTENER] ✗ Listener failed to start.', error);
        process.exit(1);
    }
};

startListener();