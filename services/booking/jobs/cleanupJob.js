const cron = require('node-cron');
const mongoose = require('mongoose');
const Booking = require('../models/bookingModel.js');
const Schedule = require('../models/scheduleModel.js');

const releaseExpiredReservations = async () => {
    const jobStartTime = new Date();
    console.log(`[CRON JOB] Starting: Release Expired Reservations at ${jobStartTime.toUTCString()}`);
    
    const expiredBookings = await Booking.find({
        status: 'RESERVED',
        reservationExpiresAt: { $lt: new Date() }
    }).limit(100);

    if (expiredBookings.length === 0) return;
    console.log(`[CRON JOB] Found ${expiredBookings.length} expired reservations.`);

    for (const booking of expiredBookings) {
        const session = await mongoose.startSession();
        session.startTransaction();
        try {
            const updateOp = { $inc: { 'legs.$[leg].detailsByCoach.$[coach].seatsLeft': booking.numberOfSeats } };
            const arrayFilters = [
                { 'leg.startStationIndex': { $gte: booking.fromIndex }, 'leg.endStationIndex': { $lte: booking.toIndex } },
                { 'coach.coachId': booking.coachId }
            ];
            const updateResult = await Schedule.updateOne({ _id: booking.scheduleId }, updateOp, { arrayFilters, session });

            if (!updateResult?.matchedCount || !updateResult?.modifiedCount) {
                throw new Error('SCHEDULE_UPDATE_FAILED');
            }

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

const start = () => {
    cron.schedule('* * * * *', releaseExpiredReservations);
    console.log('✓ Scheduled job "Release Expired Reservations" to run every minute.');
};

module.exports = { start };