const Schedule = require('../models/scheduleModel.js');
const Train = require('../models/trainModel.js');

// Helper to get user info from the trusted header
const getProviderIdFromHeader = (req) => {
    const userInfo = JSON.parse(req.headers['x-user-info']);
    console.log('[DEBUG] User info from header:', userInfo);
    return userInfo.userId;
};

/// Helper for ownership checks - CORRECTED VERSION
const verifyScheduleOwnership = async (scheduleId, providerId) => {
    // We REMOVED .lean() to get a full Mongoose document back.
    // We also use .populate() to efficiently get the train info in one query.
    const schedule = await Schedule.findById(scheduleId).populate('trainId');
    
    if (!schedule) {
        return { error: 'Schedule not found', status: 404 };
    }
    
    // The train is now populated on the schedule object
    if (!schedule.trainId) {
        return { error: 'Associated train not found', status: 404 };
    }

    if (schedule.trainId.providerId.toString() !== providerId) {
        return { error: 'Forbidden: You do not own this schedule.', status: 403 };
    }

    // Return the full Mongoose document
    return { schedule };
};

const createSchedule = async (req, res) => {
  try {
    const providerId = getProviderIdFromHeader(req);
    const train = await Train.findById(req.body.trainId);

    // Ownership check (important)
    if (!train) return res.status(404).json({ error: 'Train not found' });
    if (train.providerId.toString() !== providerId) {
      return res.status(403).json({ error: 'Forbidden: You do not own the train for which you are creating a schedule.' });
    }
    
    // The validator has already checked for consistency, so we can create the schedule.
    const schedule = new Schedule(req.body);
    await schedule.save();
    res.status(201).json(schedule);
  } catch (error) {
    // Catch the unique index violation from the model
    if (error.code === 11000) {
      return res.status(409).json({ error: 'A schedule for this train on this date already exists.' });
    }
    console.error(error);
    res.status(500).json({ error: 'Internal server error.' });
  }
};

const getSchedulesForTrain = async (req, res) => {
    try {
        const providerId = getProviderIdFromHeader(req);
        const { trainId } = req.params;
        const train = await Train.findById(trainId).lean();
        if (!train) return res.status(404).json({ error: 'Train not found' });
        if (train.providerId.toString() !== providerId) {
            return res.status(403).json({ error: 'Forbidden' });
        }
        const schedules = await Schedule.find({ trainId: trainId }).sort({ date: 'asc' }).lean();
        res.status(200).json(schedules);
    } catch (error) { res.status(500).json({ error: 'Internal server error.' }); }
};

const getAllProviderSchedules = async (req, res) => {
    try {
        const providerId = getProviderIdFromHeader(req);
        console.log('[DEBUG] Getting schedules for provider:', providerId);
        
        // Get all trains owned by this provider
        const trains = await Train.find({ providerId: providerId }).lean();
        console.log('[DEBUG] Found trains:', trains.length);
        const trainIds = trains.map(train => train._id);
        
        if (trainIds.length === 0) {
            console.log('[DEBUG] No trains found for provider');
            return res.status(200).json([]);
        }
        
        // Get all schedules for these trains (temporarily remove status filter)
        const schedules = await Schedule.find({ 
            trainId: { $in: trainIds }
            // status: 'active'  // Temporarily commented out to debug
        }).sort({ date: 'asc' }).lean();
        
        console.log('[DEBUG] Found schedules:', schedules.length);
        console.log('[DEBUG] Schedule details:', schedules.map(s => ({ 
            id: s._id, 
            trainId: s.trainId, 
            date: s.date, 
            status: s.status 
        })));
        
        res.status(200).json(schedules);
    } catch (error) { 
        console.error('[ERROR] getAllProviderSchedules:', error);
        res.status(500).json({ error: 'Internal server error.' }); 
    }
};

const updateSchedule = async (req, res) => {
    try {
        const providerId = getProviderIdFromHeader(req);
        const { scheduleId } = req.params;
        
        const { schedule, error, status } = await verifyScheduleOwnership(scheduleId, providerId);
        if (error) return res.status(status).json({ error });

        // Check for updating past schedules
        const scheduleDate = new Date(schedule.date);
        const today = new Date("2025-10-14T14:34:39+05:30"); // Using the specified current time
        today.setHours(0, 0, 0, 0);
        if (scheduleDate <= today) {
            return res.status(400).json({ error: 'Cannot update a schedule for a past or current date.' });
        }

        delete req.body.trainId; 
        
        Object.assign(schedule, req.body);
        const updatedSchedule = await schedule.save();

        res.status(200).json(updatedSchedule);
    } catch (error) {
        // --- THIS IS THE MODIFIED PART ---
        // Catch the unique index violation from the model.
        // This will now handle the rescheduling conflict.
        if (error.code === 11000) {
            return res.status(409).json({ error: 'A schedule for this train on the new date already exists.' });
        }
        
        // Fallback for any other errors
        console.error(error);
        res.status(500).json({ error: 'Internal server error.' });
    }
};

const deleteSchedule = async (req, res) => {
    try {
        const providerId = getProviderIdFromHeader(req);
        const { scheduleId } = req.params;
        const { error, status } = await verifyScheduleOwnership(scheduleId, providerId);
        if (error) return res.status(status).json({ error });
        await Schedule.findByIdAndDelete(scheduleId);
        res.status(200).json({ message: 'Schedule deleted.' });
    } catch (error) { res.status(500).json({ error: 'Internal server error.' }); }
};

module.exports = { createSchedule, getSchedulesForTrain, getAllProviderSchedules, updateSchedule, deleteSchedule };