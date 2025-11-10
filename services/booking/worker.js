// worker.js

require('dotenv').config();
const mongoose = require('mongoose');
const { connectQueue, getChannel, onConnected } = require('./services/queue');
const Booking = require('./models/bookingModel');
const Schedule = require('./models/scheduleModel');

const { ObjectId } = mongoose.Types;

// --- BOOKING JOB PROCESSOR (Unchanged) ---
const processBookingJob = async (msg, channel) => {
    // ... your existing processBookingJob code ...
    // This function remains the same.
    let payload;
    try {
        payload = JSON.parse(msg.content.toString());
    } catch (parseError) {
        console.error('[BOOKING-WORKER] Invalid job payload. Discarding message.', parseError);
        channel.ack(msg);
        return;
    }

    const { bookingId } = payload;
    if (!ObjectId.isValid(bookingId)) {
        console.error(`[BOOKING-WORKER] Received job with invalid booking ID: ${bookingId}`);
        channel.ack(msg);
        return;
    }

    const session = await mongoose.startSession();
    try {
        session.startTransaction();

        const booking = await Booking.findById(bookingId).session(session);
        if (!booking) {
            await session.abortTransaction();
            console.warn(`[BOOKING-WORKER] Booking ${bookingId} no longer exists. Skipping.`);
            return;
        }

        if (booking.status !== 'PENDING') {
            await session.abortTransaction();
            console.log(`[BOOKING-WORKER] Booking ${bookingId} already processed with status ${booking.status}.`);
            return;
        }

        if (typeof booking.finalPrice !== 'number' || !Number.isFinite(booking.finalPrice) || booking.finalPrice <= 0) {
            const perSeatFallback = Number(booking.unitPrice) || Number(booking.basePricePerSeat);
            const computedFallback = Math.round((perSeatFallback * booking.numberOfSeats || 0) * 100) / 100;
            if (Number.isFinite(computedFallback) && computedFallback > 0) {
                booking.finalPrice = computedFallback;
                console.warn(`[BOOKING-WORKER] Booking ${bookingId} missing final price. Applied fallback value ${computedFallback}.`);
            } else {
                throw new Error('FINAL_PRICE_MISSING');
            }
        }

        const updateResult = await Schedule.updateOne(
            { _id: booking.scheduleId },
            { $inc: { 'legs.$[leg].detailsByCoach.$[coach].seatsLeft': -booking.numberOfSeats } },
            {
                arrayFilters: [
                    {
                        'leg.startStationIndex': { $gte: booking.fromIndex },
                        'leg.endStationIndex': { $lte: booking.toIndex }
                    },
                    {
                        'coach.coachId': booking.coachId,
                        'coach.seatsLeft': { $gte: booking.numberOfSeats }
                    }
                ],
                session
            }
        );

        if (!updateResult?.matchedCount || !updateResult?.modifiedCount) {
            throw new Error('SEATS_UNAVAILABLE');
        }

        booking.status = 'RESERVED';
        booking.reservationExpiresAt = new Date(Date.now() + 5 * 60 * 1000);  // 5 minutes from now
        await booking.save({ session });

        await session.commitTransaction();
        console.log(`[BOOKING-WORKER] ✓ Successfully reserved seats for booking ${bookingId}.`);
    } catch (error) {
        await session.abortTransaction();
        console.error(`[BOOKING-WORKER] ✗ Failed to process booking ${bookingId}: ${error.message}`);
        const failureReason = ['SEATS_UNAVAILABLE', 'FINAL_PRICE_MISSING'].includes(error.message)
            ? error.message
            : 'BOOKING_PROCESSING_ERROR';
        await Booking.findByIdAndUpdate(bookingId, {
            status: 'FAILED',
            failureReason
        });
    } finally {
        session.endSession();
        channel.ack(msg);
    }
};


// --- PAYMENT CONFIRMATION JOB PROCESSOR (Unchanged) ---
const processConfirmationJob = async (msg, channel) => {
    // ... your existing processConfirmationJob code ...
    // This function remains the same.
    let payload;
    try {
        payload = JSON.parse(msg.content.toString());
    } catch (parseError) {
        console.error('[CONFIRM-WORKER] Invalid confirmation payload. Discarding message.', parseError);
        channel.ack(msg);
        return;
    }

    const { bookingId, status } = payload;
    if (!ObjectId.isValid(bookingId) || !['SUCCESS', 'FAILED'].includes(status)) {
        console.warn(`[CONFIRM-WORKER] Invalid payload for booking ${bookingId}. Discarding.`);
        channel.ack(msg);
        return;
    }

    const session = await mongoose.startSession();
    try {
        session.startTransaction();

        const booking = await Booking.findById(bookingId).session(session);
        if (!booking || booking.status !== 'RESERVED') {
            await session.abortTransaction();
            console.warn(`[CONFIRM-WORKER] Booking ${bookingId} not found or not in RESERVED state. Skipping.`);
            return;
        }

        if (status === 'SUCCESS') {
            // --- SIMPLIFIED SUCCESS LOGIC ---
            booking.status = 'CONFIRMED';
            booking.failureReason = undefined;
            
            // Simply read the pre-calculated time from the booking document
            if (booking.journeyEndTime) {
                booking.reservationExpiresAt = booking.journeyEndTime;
                console.log(`[CONFIRM-WORKER] ✓ Booking ${bookingId} CONFIRMED. Set to expire after arrival at ${booking.reservationExpiresAt.toUTCString()}`);
            } else {
                // If calculation failed earlier, just unset the hold expiration
                booking.reservationExpiresAt = undefined;
                console.log(`[CONFIRM-WORKER] ✓ Booking ${bookingId} CONFIRMED. Final arrival time not available.`);
            }

            await booking.save({ session });


        } 
        else { // status === 'FAILED'
            
            // Step 1: Release the seats using the exact same logic as the cron job
            const updateOp = { $inc: { 'legs.$[leg].detailsByCoach.$[coach].seatsLeft': booking.numberOfSeats } };
            const arrayFilters = [
                { 'leg.startStationIndex': { $gte: booking.fromIndex }, 'leg.endStationIndex': { $lte: booking.toIndex } },
                { 'coach.coachId': booking.coachId }
            ];
            const updateResult = await Schedule.updateOne({ _id: booking.scheduleId }, updateOp, { arrayFilters, session });

            // Safety check to ensure the seat release was successful
            if (!updateResult?.matchedCount || !updateResult?.modifiedCount) {
                throw new Error('SCHEDULE_UPDATE_FAILED');
            }
            console.log(`[CONFIRM-WORKER] ✓ Released ${booking.numberOfSeats} seat(s) for failed booking ${bookingId}.`);

            // Step 2: Update the booking status
            booking.status = 'FAILED_SEAT_RELEASED';
            booking.failureReason = 'PAYMENT_FAILED';
            await booking.save({ session });
            console.log(`[CONFIRM-WORKER] ✓ Booking ${bookingId} status updated to FAILED_SEAT_RELEASED.`);
        }

        await session.commitTransaction();

    } catch (error) {
        await session.abortTransaction();
        console.error(`[CONFIRM-WORKER] ✗ Error processing confirmation for booking ${bookingId}:`, error);
    } finally {
        session.endSession();
        channel.ack(msg);
    }
};

// Update the processSeatReleaseJob function to handle cancellations:
const processSeatReleaseJob = async (msg, channel) => {
    let payload;
    try {
        payload = JSON.parse(msg.content.toString());
    } catch (parseError) {
        console.error('[SEAT-RELEASE-WORKER] Invalid job payload. Discarding message.', parseError);
        channel.ack(msg);
        return;
    }

    const { bookingId, scheduleId, coachId, numberOfSeats, fromIndex, toIndex, reason } = payload;
    const logPrefix = reason === 'CANCELLATION' ? '[CANCELLATION-WORKER]' : '[SEAT-RELEASE-WORKER]';
    
    console.log(`${logPrefix} Processing seat release for booking ${bookingId}. Reason: ${reason || 'EXPIRATION'}`);

    // Basic validation
    if (!scheduleId || !coachId || !numberOfSeats || fromIndex == null || toIndex == null) {
        console.error(`${logPrefix} Job for booking ${bookingId} has missing data. Discarding.`);
        channel.ack(msg);
        return;
    }

    // 🔒 IDEMPOTENCY CHECK: Prevent duplicate seat releases when multiple replicas exist
    if (ObjectId.isValid(bookingId)) {
        const booking = await Booking.findById(bookingId);
        
        // Check if seats were already released
        if (booking && (booking.status === 'FAILED_SEAT_RELEASED' || booking.status === 'CANCELLED_SEAT_RELEASED')) {
            console.log(`${logPrefix} ⏭️  Booking ${bookingId} already has status ${booking.status}. Seats already released. Skipping to prevent duplicate release.`);
            channel.ack(msg);
            return;
        }
        
        // If booking doesn't exist, it might have been deleted - check if we should skip
        if (!booking) {
            console.warn(`${logPrefix} ⚠️  Booking ${bookingId} not found. May have been already processed. Attempting seat release anyway...`);
        }
    }

    const session = await mongoose.startSession();
    try {
        session.startTransaction();

        // Release seats using the same logic
        const updateOp = { $inc: { 'legs.$[leg].detailsByCoach.$[coach].seatsLeft': numberOfSeats } };
        const arrayFilters = [
            { 'leg.startStationIndex': { $gte: fromIndex }, 'leg.endStationIndex': { $lte: toIndex } },
            { 'coach.coachId': coachId }
        ];
        const updateResult = await Schedule.updateOne({ _id: scheduleId }, updateOp, { arrayFilters, session });

        if (!updateResult?.matchedCount || !updateResult?.modifiedCount) {
            console.warn(`${logPrefix} ⚠ Schedule update failed for booking ${bookingId}. The schedule may have been modified or deleted. Matched: ${updateResult?.matchedCount}, Modified: ${updateResult?.modifiedCount}`);
        } else {
            console.log(`${logPrefix} ✓ Successfully incremented seats for schedule ${scheduleId}`);
        }

        // 🔒 Update booking status atomically to mark seats as released
        if (reason === 'CANCELLATION' && ObjectId.isValid(bookingId)) {
            // Use findOneAndUpdate with status check to ensure atomic update
            const updatedBooking = await Booking.findOneAndUpdate(
                { _id: bookingId, status: 'CANCELLED' },
                { $set: { status: 'CANCELLED_SEAT_RELEASED' } },
                { session, new: true }
            );
            if (updatedBooking) {
                console.log(`${logPrefix} ✓ Updated booking ${bookingId} status to CANCELLED_SEAT_RELEASED.`);
            } else {
                console.log(`${logPrefix} ⚠️  Booking ${bookingId} was not in CANCELLED status, skip status update.`);
            }
        } else if (ObjectId.isValid(bookingId)) {
            // For expiration/failure, mark as FAILED_SEAT_RELEASED
            const updatedBooking = await Booking.findOneAndUpdate(
                { _id: bookingId, status: { $in: ['RESERVED', 'FAILED'] } },
                { $set: { status: 'FAILED_SEAT_RELEASED' } },
                { session, new: true }
            );
            if (updatedBooking) {
                console.log(`${logPrefix} ✓ Updated booking ${bookingId} status to FAILED_SEAT_RELEASED.`);
            }
        }

        await session.commitTransaction();
        console.log(`${logPrefix} ✓ Released ${numberOfSeats} seat(s) for booking ${bookingId}.`);
    } catch (error) {
        await session.abortTransaction();
        console.error(`${logPrefix} ✗ CRITICAL: Failed to release seats for booking ${bookingId}. Manual check required.`, error);
    } finally {
        session.endSession();
        channel.ack(msg);
    }
};


// --- MAIN WORKER STARTUP LOGIC (Modified) ---

const registerConsumers = () => {
    const channel = getChannel();
    if (!channel) {
        console.log('[WORKER] RabbitMQ channel not available. Consumers will be registered upon connection.');
        return;
    }

    const bookingQueue = process.env.BOOKING_QUEUE_NAME;
    const confirmationQueue = process.env.PAYMENT_CONFIRMATION_QUEUE_NAME;
    const seatReleaseQueue = process.env.SEAT_RELEASE_QUEUE_NAME;

    if (!bookingQueue || !confirmationQueue || !seatReleaseQueue) {
        console.error('✗ Worker: Required queue names are missing in environment configuration.');
        return;
    }

    channel.prefetch(1);
    console.log('[WORKER] Registering consumers...');

    channel.consume(bookingQueue, (msg) => processBookingJob(msg, channel), { noAck: false });
    console.log(`✓ Booking worker is listening to queue: ${bookingQueue}`);

    channel.consume(confirmationQueue, (msg) => processConfirmationJob(msg, channel), { noAck: false });
    console.log(`✓ Confirmation worker is listening to queue: ${confirmationQueue}`);

    channel.consume(seatReleaseQueue, (msg) => processSeatReleaseJob(msg, channel), { noAck: false });
    console.log(`✓ Seat Release worker is listening to queue: ${seatReleaseQueue}`);
};

const startWorkers = async () => {
    try {
        await mongoose.connect(process.env.MONGO_URI);
        console.log('[WORKER] ✓ Worker process connected to MongoDB.');
        
        // Listen for connection events to re-register consumers
        onConnected(() => {
            console.log('[WORKER] ✓ RabbitMQ connection (re)established.');
            registerConsumers();
        });
        
        // Initial connection attempt
        console.log('[WORKER] ... Attempting to connect to RabbitMQ...');
        await connectQueue();

    } catch (error) {
        console.error('[WORKER] ✗ Worker failed during initial setup.', error);
        process.exit(1);
    }
};

startWorkers();