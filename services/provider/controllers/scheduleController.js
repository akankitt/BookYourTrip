const Schedule = require('../models/scheduleModel.js');
const Train = require('../models/trainModel.js');

const createSchedule = async (req, res) => {
  try {
    const { trainId } = req.body;
    const train = await Train.findById(trainId);
    if (!train) return res.status(404).json({ error: 'Train not found' });
    if (train.providerId.toString() !== req.providerId) {
      return res.status(403).json({ error: 'Forbidden: You can only create schedules for your own trains' });
    }
    const schedule = await Schedule.create(req.body);
    res.status(201).json(schedule);
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ error: 'A schedule for this train on this date already exists.' });
    }
    res.status(400).json({ error: error.message });
  }
};

module.exports = { createSchedule };