const Schedule = require('../models/scheduleModel.js');
const Train = require('../models/trainModel.js');

// Helper to get user info from the trusted header
const getProviderIdFromHeader = (req) => {
    const userInfo = JSON.parse(req.headers['x-user-info']);
    return userInfo.userId;
};

// Helper for ownership checks
const verifyScheduleOwnership = async (scheduleId, providerId) => {
    const schedule = await Schedule.findById(scheduleId).lean();
    if (!schedule) return { error: 'Schedule not found', status: 404 };
    const train = await Train.findById(schedule.trainId).lean();
    if (!train) return { error: 'Associated train not found', status: 404 };
    if (train.providerId.toString() !== providerId) {
        return { error: 'Forbidden: You do not own this schedule.', status: 403 };
    }
    return { schedule, train };
};

const createSchedule = async (req, res) => {
  try {
    const providerId = getProviderIdFromHeader(req);
    const { trainId, legs } = req.body;
    const train = await Train.findById(trainId).lean();
    if (!train) return res.status(404).json({ error: 'Train not found' });
    if (train.providerId.toString() !== providerId) {
      return res.status(403).json({ error: 'Forbidden' });
    }
    const expectedNumberOfLegs = train.stops.length - 1;
    if (legs.length !== expectedNumberOfLegs) {
      return res.status(400).json({ error: `Invalid number of legs.` });
    }
    // ... (rest of the logic is the same)
    const schedule = new Schedule(req.body);
    await schedule.save();
    res.status(201).json(schedule);
  } catch (error) { res.status(500).json({ error: 'Internal server error.' }); }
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

const updateSchedule = async (req, res) => {
    try {
        const providerId = getProviderIdFromHeader(req);
        const { scheduleId } = req.params;
        const { error, status } = await verifyScheduleOwnership(scheduleId, providerId);
        if (error) return res.status(status).json({ error });
        delete req.body.trainId;
        const updatedSchedule = await Schedule.findByIdAndUpdate(scheduleId, req.body, { new: true });
        res.status(200).json(updatedSchedule);
    } catch (error) { res.status(500).json({ error: 'Internal server error.' }); }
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

module.exports = { createSchedule, getSchedulesForTrain, updateSchedule, deleteSchedule };