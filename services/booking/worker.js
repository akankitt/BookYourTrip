require('dotenv').config({ path: __dirname + '/../../envs/booking.env' });
const mongoose = require('mongoose');
const { connectQueue, getChannel } = require('./services/queue');
// Import models from the correct /models directory
const Booking = require('./models/bookingModel');
const Schedule = require('./models/scheduleModel');

// --- BOOKING JOB PROCESSOR ---
const processBookingJob = async (msg, channel) => {
    const { bookingId } = JSON.parse(msg.content.toString());
    console.log(`[BOOKING-WORKER] Received job for booking ID: ${bookingId}`);
    
    // --- THIS IS THE CRITICAL FIX ---
    // Start the session from the main 'mongoose' object, which holds the
    // default connection for this process, instead of the non-existent 'db' object.
    const session = await mongoose.startSession();
    session.startTransaction();

    try {
        const booking = await Booking.findById(bookingId).session(session);
        if (!booking || booking.status !== 'PENDING') {
            console.log(`[BOOKING-WORKER] Booking ${bookingId} invalid or already processed. Acknowledging.`);
            return channel.ack(msg);
        }

        const updateOp = { $inc: { 'legs.$[leg].detailsByCoach.$[coach].seatsLeft': -booking.numberOfSeats } };
        const arrayFilters = [
            { 'leg.startStationIndex': { $gte: booking.fromIndex }, 'leg.endStationIndex': { $lte: booking.toIndex } },
            { 'coach.coachId': booking.coachId, 'coach.seatsLeft': { $gte: booking.numberOfSeats } }
        ];

        const updateResult = await Schedule.updateOne({ _id: booking.scheduleId }, updateOp, { arrayFilters, session });

        if (updateResult.matchedCount === 0 || updateResult.modifiedCount === 0) {
            throw new Error('SEATS_UNAVAILABLE');
        }

        booking.status = 'RESERVED';
        booking.reservationExpiresAt = new Date(Date.now() + 10 * 60 * 1000);
        await booking.save({ session });
        
        await session.commitTransaction();
        console.log(`[BOOKING-WORKER] ✓ Successfully reserved seat for booking ${bookingId}.`);
    } catch (error) {
        await session.abortTransaction();
        console.error(`[BOOKING-WORKER] ✗ Failed to process booking ${bookingId}:`, error.message);
        await Booking.findByIdAndUpdate(bookingId, { status: 'FAILED', failureReason: error.message });
    } finally {
        session.endSession();
        channel.ack(msg);
    }
};

// --- PAYMENT CONFIRMATION JOB PROCESSOR ---
const processConfirmationJob = async (msg, channel) => {
    try {
        const { bookingId, status } = JSON.parse(msg.content.toString());
        console.log(`[CONFIRM-WORKER] Received payment status '${status}' for booking ${bookingId}`);

        const booking = await Booking.findById(bookingId);
        if (!booking || booking.status !== 'RESERVED') {
            console.warn(`[CONFIRM-WORKER] Booking ${bookingId} not in RESERVED state. Ignoring.`);
            return channel.ack(msg);
        }
        
        booking.status = status === 'SUCCESS' ? 'CONFIRMED' : 'FAILED';
        booking.failureReason = status !== 'SUCCESS' ? 'PAYMENT_FAILED' : undefined;
        await booking.save();
        console.log(`[CONFIRM-WORKER] ✓ Booking ${bookingId} status updated to ${booking.status}.`);
    } catch (error) {
        console.error('[CONFIRM-WORKER] Error processing confirmation:', error);
    } finally {
        channel.ack(msg);
    }
};

// --- MAIN WORKER STARTUP LOGIC ---
const startWorkers = async () => {
    try {
        await mongoose.connect(process.env.MONGO_URI);
        console.log('✓ Worker process connected to MongoDB.');
        await connectQueue();
    } catch (error) {
        console.error('✗ Worker failed to connect to DB or Queue.', error);
        process.exit(1);
    }

    const channel = getChannel();
    const bookingQueue = process.env.BOOKING_QUEUE_NAME;
    const confirmationQueue = process.env.PAYMENT_CONFIRMATION_QUEUE_NAME;

    channel.prefetch(1);

    channel.consume(bookingQueue, (msg) => processBookingJob(msg, channel), { noAck: false });
    console.log(`✓ Booking worker is listening to queue: ${bookingQueue}`);
    
    channel.consume(confirmationQueue, (msg) => processConfirmationJob(msg, channel), { noAck: false });
    console.log(`✓ Confirmation worker is listening to queue: ${confirmationQueue}`);
};

startWorkers();