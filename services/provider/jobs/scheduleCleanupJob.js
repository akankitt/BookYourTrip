const cron = require('node-cron');
// We now need BOTH models to perform the calculation.
const Schedule = require('../models/scheduleModel');
const Train = require('../models/trainModel'); // This might be unused if we use populate, but it's good practice to have it.

const archivePastSchedules = async () => {
    const jobStartTime = new Date();
    console.log(`[CRON JOB] Starting job: Archive Completed Schedules at ${jobStartTime.toUTCString()}`);
    
    try {
        const now = new Date();
        
        // --- Step 1: Find candidate schedules to check ---
        // We look for schedules that started anytime before today. This is an efficient
        // first-pass filter to avoid checking every schedule in the database.
        // We use Mongoose's .populate() to efficiently fetch the train's stops at the same time.
        const candidateSchedules = await Schedule.find({ date: { $lt: now } })
            .populate({
                path: 'trainId',
                select: 'stops' // We only need the 'stops' array from the Train model
            })
            .lean(); // .lean() makes the query much faster as it returns plain JS objects

        if (candidateSchedules.length === 0) {
            console.log('[CRON JOB] No candidate schedules found to process.');
            return;
        }

        console.log(`[CRON JOB] Found ${candidateSchedules.length} candidate schedules to analyze.`);
        const schedulesToDelete = [];

        // --- Step 2: Analyze each candidate to calculate its true end-of-life ---
        for (const schedule of candidateSchedules) {
            // Safety check in case a train was deleted but its schedules were not
            if (!schedule.trainId || !schedule.trainId.stops || schedule.trainId.stops.length === 0) {
                continue;
            }

            // Get the very last stop from the train's route
            const lastStop = schedule.trainId.stops[schedule.trainId.stops.length - 1];

            // --- Step 3: Calculate the final arrival date and time ---
            const finalArrivalDateTime = new Date(schedule.date);

            // Add the day offset from the last stop
            if (lastStop.dayOffset && lastStop.dayOffset > 0) {
                finalArrivalDateTime.setUTCDate(finalArrivalDateTime.getUTCDate() + lastStop.dayOffset);
            }

            // Parse and set the arrival time (HH:MM)
            if (lastStop.arrivalTime && lastStop.arrivalTime.includes(':')) {
                const [hours, minutes] = lastStop.arrivalTime.split(':').map(Number);
                finalArrivalDateTime.setUTCHours(hours, minutes, 0, 0);
            }

            // --- Step 4: Compare and decide ---
            // If the calculated final arrival time is in the past, this schedule is safe to delete.
            if (finalArrivalDateTime < now) {
                schedulesToDelete.push(schedule._id);
            }
        }

        // --- Step 5: Perform the bulk deletion ---
        if (schedulesToDelete.length > 0) {
            console.log(`[CRON JOB] Deleting ${schedulesToDelete.length} fully completed schedules.`);
            const result = await Schedule.deleteMany({
                _id: { $in: schedulesToDelete }
            });
            console.log(`[CRON JOB] Successfully deleted ${result.deletedCount} completed schedules.`);
        } else {
            console.log('[CRON JOB] No schedules were old enough to be deleted.');
        }

    } catch (error) {
        console.error('[CRON JOB] CRITICAL ERROR during schedule cleanup:', error);
    } finally {
        const jobEndTime = new Date();
        const duration = (jobEndTime.getTime() - jobStartTime.getTime()) / 1000;
        console.log(`[CRON JOB] Finished job in ${duration} seconds.`);
    }
};

const start = () => {
    // Run at 2:15 AM UTC every day.
    cron.schedule('20 16 * * *', archivePastSchedules, { timezone: "UTC" });
    console.log('Scheduled job "Archive Completed Schedules" to run daily at 21:50 IST.');

    // Optional: Run the job once on startup for immediate cleanup during development
    // archivePastSchedules();
};

module.exports = { start };