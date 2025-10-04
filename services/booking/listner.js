// listener.js (Updated)

require('dotenv').config({ path: __dirname + '/../../envs/booking.env' });
const mongoose = require('mongoose');
const { connectQueue, sendToQueue } = require('./services/queue');
const Booking = require('./models/bookingModel');

const startListener = async () => {
    try {
        // 1. Connect to services
        await mongoose.connect(process.env.MONGO_URI);
        console.log('✓ Listener connected to MongoDB.');
        await connectQueue();
        console.log('✓ Listener connected to RabbitMQ.');

        const seatReleaseQueue = process.env.SEAT_RELEASE_QUEUE_NAME;

        // 2. Define the Change Stream Pipeline (MODIFIED)
        // We now listen for ANY delete operation. The logic to check the status
        // will be handled in our application code.
        const pipeline = [
            {
                $match: {
                    operationType: 'delete'
                }
            }
        ];

        // 3. Start watching the 'bookings' collection
        console.log('... Starting Change Stream listener for all booking deletions ...');
        const changeStream = Booking.watch(pipeline, { fullDocumentBeforeChange: 'whenAvailable' });

        // 4. Handle incoming change events (MODIFIED LOGIC)
        changeStream.on('change', (change) => {
            const deletedBooking = change.fullDocumentBeforeChange;

            if (!deletedBooking) {
                console.error('[LISTENER] ✗ Change event is missing the full document before change. Cannot process.');
                return;
            }

            console.log(`[LISTENER] Detected deletion for booking ${deletedBooking._id} with status '${deletedBooking.status}'.`);

            // --- THIS IS THE CRUCIAL CHECK ---
            // Only if the deleted booking was in the 'RESERVED' state do we release the seats.
            if (deletedBooking.status === 'RESERVED') {
                // Construct the job payload with all necessary info to release the seats
                const jobData = {
                    bookingId: deletedBooking._id,
                    scheduleId: deletedBooking.scheduleId,
                    coachId: deletedBooking.coachId,
                    numberOfSeats: deletedBooking.numberOfSeats,
                    fromIndex: deletedBooking.fromIndex,
                    toIndex: deletedBooking.toIndex,
                };

                // Send the job to the new queue
                sendToQueue(seatReleaseQueue, jobData);
                console.log(`[LISTENER] ✓ Status was 'RESERVED'. Sent job to queue '${seatReleaseQueue}' to release seats.`);
            } else {
                // If a 'CONFIRMED' or other status booking is deleted by TTL, we log it but do nothing.
                console.log(`[LISTENER] Ignoring deletion because status was not 'RESERVED'. No action taken.`);
            }
        });

        changeStream.on('error', (error) => {
            console.error('✗ MongoDB Change Stream Error:', error);
            process.exit(1);
        });

    } catch (error)
    {
        console.error('✗ Listener failed to start.', error);
        process.exit(1);
    }
};

startListener();