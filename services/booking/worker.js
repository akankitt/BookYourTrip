require('dotenv').config({ path: __dirname + '/../../envs/booking.env' });
const mongoose = require('mongoose');
const { connectQueue, getChannel } = require('./services/queue');
const Booking = require('./models/bookingModel');
const Schedule = require('./models/scheduleModel');

const { ObjectId } = mongoose.Types;

// --- BOOKING JOB PROCESSOR ---
const processBookingJob = async (msg, channel) => {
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

// --- PAYMENT CONFIRMATION JOB PROCESSOR ---
const processConfirmationJob = async (msg, channel) => {
    let payload;
    try {
        payload = JSON.parse(msg.content.toString());
    } catch (parseError) {
        console.error('[CONFIRM-WORKER] Invalid confirmation payload. Discarding message.', parseError);
        channel.ack(msg);
        return;
    }

    const { bookingId, status } = payload;

    if (!ObjectId.isValid(bookingId)) {
        console.warn(`[CONFIRM-WORKER] Invalid booking ID in confirmation: ${bookingId}`);
        channel.ack(msg);
        return;
    }

    if (!['SUCCESS', 'FAILED'].includes(status)) {
        console.warn(`[CONFIRM-WORKER] Unknown payment status '${status}' for booking ${bookingId}.`);
        channel.ack(msg);
        return;
    }

    try {
        const booking = await Booking.findById(bookingId);
        if (!booking) {
            console.warn(`[CONFIRM-WORKER] Booking ${bookingId} not found. Skipping.`);
            return;
        }

        if (booking.status !== 'RESERVED') {
            console.warn(`[CONFIRM-WORKER] Booking ${bookingId} is in status ${booking.status}. Expected RESERVED.`);
            return;
        }

        // --- THIS LOGIC IS NOW UPDATED ---
        if (status === 'SUCCESS') {
            booking.status = 'CONFIRMED';
            booking.failureReason = undefined;
            // Unset the expiration date as it's no longer needed
            booking.reservationExpiresAt = undefined; 
        } else { // status === 'FAILED'
            booking.status = 'FAILED';
            booking.failureReason = 'PAYMENT_FAILED';
        }
        // -----------------------------------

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
    if (!channel) {
        console.error('✗ Worker could not obtain a RabbitMQ channel. Exiting.');
        process.exit(1);
    }

    const bookingQueue = process.env.BOOKING_QUEUE_NAME;
    const confirmationQueue = process.env.PAYMENT_CONFIRMATION_QUEUE_NAME;

    if (!bookingQueue || !confirmationQueue) {
        console.error('✗ Required queue names are missing in environment configuration.');
        process.exit(1);
    }

    channel.prefetch(1);

    channel.consume(bookingQueue, (msg) => processBookingJob(msg, channel), { noAck: false });
    console.log(`✓ Booking worker is listening to queue: ${bookingQueue}`);
    
    channel.consume(confirmationQueue, (msg) => processConfirmationJob(msg, channel), { noAck: false });
    console.log(`✓ Confirmation worker is listening to queue: ${confirmationQueue}`);
};

startWorkers();