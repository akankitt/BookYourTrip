const cron = require('node-cron');
const mongoose = require('mongoose');
const Booking = require('../models/bookingModel.js');
const Schedule = require('../models/scheduleModel.js');

/**
 * JOB 1: Handles reservations that were held but never paid for.
 * It finds 'RESERVED' bookings where the 10-minute hold time has passed.
 */
const releaseExpiredReservations = async () => {
    const jobStartTime = new Date();
    console.log(`[CRON JOB] Starting: Release Expired Reservations at ${jobStartTime.toUTCString()}`);
    
    const expiredBookings = await Booking.find({
        status: 'RESERVED',
        reservationExpiresAt: { $lt: new Date() }
    }).limit(100);

    if (expiredBookings.length === 0) return;
    console.log(`[CRON JOB] Found ${expiredBookings.length} expired reservations to release.`);

    for (const booking of expiredBookings) {
        const session = await mongoose.startSession();
        session.startTransaction();
        try {
            // Return the seats to the schedule's inventory
            const updateOp = { $inc: { 'legs.$[leg].detailsByCoach.$[coach].seatsLeft': booking.numberOfSeats } };
            const arrayFilters = [
                { 'leg.startStationIndex': { $gte: booking.fromIndex }, 'leg.endStationIndex': { $lte: booking.toIndex } },
                { 'coach.coachId': booking.coachId }
            ];
            const updateResult = await Schedule.updateOne({ _id: booking.scheduleId }, updateOp, { arrayFilters, session });

            if (!updateResult?.matchedCount || !updateResult?.modifiedCount) {
                throw new Error('SCHEDULE_UPDATE_FAILED');
            }

            // Update the booking status to a final 'EXPIRED' state
            booking.status = 'EXPIRED';
            booking.failureReason = 'Payment time expired.';
            await booking.save({ session });

            await session.commitTransaction();
            console.log(`[CRON JOB] ✓ Released seat for expired booking ${booking._id}`);
        } catch (error) {
            await session.abortTransaction();
            console.error(`[CRON JOB] ✗ Failed to release seat for booking ${booking._id}:`, error);
        } finally {
            session.endSession();
        }
    }
};

/**
 * JOB 2: Handles bookings where a payment was attempted but failed.
 * It finds 'FAILED' bookings and releases the seats that were held during the attempt.
 */
const cleanupFailedBookings = async () => {
    const jobStartTime = new Date();
    console.log(`[CRON JOB] Starting: Cleanup Failed Bookings at ${jobStartTime.toUTCString()}`);

    const failedBookings = await Booking.find({
        status: 'FAILED',
        failureReason: { $in: ['PAYMENT_FAILED', 'PAYMENT_CANCELED'] }
    }).limit(100);

    if (failedBookings.length === 0) return;
    console.log(`[CRON JOB] Found ${failedBookings.length} failed bookings to clean up.`);

    for (const booking of failedBookings) {
        const session = await mongoose.startSession();
        session.startTransaction();
        try {
            // Return the seats to the schedule's inventory
            const updateOp = { $inc: { 'legs.$[leg].detailsByCoach.$[coach].seatsLeft': booking.numberOfSeats } };
            const arrayFilters = [
                { 'leg.startStationIndex': { $gte: booking.fromIndex }, 'leg.endStationIndex': { $lte: booking.toIndex } },
                { 'coach.coachId': booking.coachId }
            ];
            const updateResult = await Schedule.updateOne({ _id: booking.scheduleId }, updateOp, { arrayFilters, session });

            if (!updateResult?.matchedCount || !updateResult?.modifiedCount) {
                throw new Error('SCHEDULE_UPDATE_FAILED');
            }

            // Update the booking status to a final "cleaned" state
            booking.status = 'FAILED_SEAT_RELEASED';
            await booking.save({ session });

            await session.commitTransaction();
            console.log(`[CRON JOB] ✓ Released seat for failed booking ${booking._id}`);
        } catch (error) {
            await session.abortTransaction();
            console.error(`[CRON JOB] ✗ Failed to clean up booking ${booking._id}:`, error);
        } finally {
            session.endSession();
        }
    }
};


/**
 * Schedules BOTH jobs to run at their own intervals.
 */
const start = () => {
    // This job runs every minute to quickly release expired reservations.
    cron.schedule('* * * * *', releaseExpiredReservations);
    console.log('✓ Scheduled job "Release Expired Reservations" to run every minute.');

    // This job runs every 3 minutes to clean up bookings from failed payments.
    cron.schedule('*/3 * * * *', cleanupFailedBookings);
    console.log('✓ Scheduled job "Cleanup Failed Bookings" to run every 3 minutes.');
};

module.exports = { start };