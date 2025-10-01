const Schedule = require('../models/scheduleModel.js');
const Train = require('../models/trainModel.js');

const verifyScheduleOwnership = async (scheduleId, providerId) => {
    const schedule = await Schedule.findById(scheduleId).lean();
    if (!schedule) return { error: 'Schedule not found', status: 404 };

    const train = await Train.findById(schedule.trainId).lean();
    if (!train) return { error: 'Associated train not found', status: 404 };

    if (train.providerId.toString() !== providerId) {
        return { error: 'Forbidden: You do not own the train this schedule belongs to.', status: 403 };
    }

    return { schedule, train }; // Return data if successful
};

const createSchedule = async (req, res) => {
  try {
    const { trainId, legs } = req.body;

    // --- 1. Security Check: Verify the provider owns the train ---
    // We use .lean() for a faster, read-only query
    const train = await Train.findById(trainId).lean();
    if (!train) {
        return res.status(404).json({ error: 'Train not found' });
    }
    if (train.providerId.toString() !== req.providerId) {
        return res.status(403).json({ error: 'Forbidden: You can only create schedules for your own trains' });
    }

    // --- 2. Logical Integrity Check: Verify journey legs are complete and contiguous ---
    const expectedNumberOfLegs = train.stops.length - 1;
    if (legs.length !== expectedNumberOfLegs) {
      return res.status(400).json({ 
        error: `Data integrity error: The number of legs provided (${legs.length}) does not match the expected number for this train (${expectedNumberOfLegs}).`
      });
    }

    // Create a simple way to look up legs for fast checking
    const legsSet = new Set(legs.map(leg => `${leg.startStationIndex}->${leg.endStationIndex}`));

    for (let i = 0; i < expectedNumberOfLegs; i++) {
      const expectedLeg = `${i}->${i + 1}`;
      if (!legsSet.has(expectedLeg)) {
        return res.status(400).json({
          error: `Data integrity error: The schedule is missing the required journey leg from stop index ${i} to ${i + 1}.`
        });
      }
    }
    
    // You could add a similar check for basePricesByLeg here if desired.

    // --- 3. Create the Schedule ---
    const schedule = new Schedule(req.body);
    await schedule.save();

    res.status(201).json(schedule);
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ error: 'A schedule for this train on this date already exists.' });
    }
    console.error("Schedule creation failed:", error);
    res.status(500).json({ error: 'An internal server error occurred.' });
  }
};

const getSchedulesForTrain = async (req, res) => {
    try {
        const { trainId } = req.params;

        // Security check: Ensure the provider owns this train before showing its schedules.
        const train = await Train.findById(trainId).lean();
        if (!train) return res.status(404).json({ error: 'Train not found' });
        if (train.providerId.toString() !== req.providerId) {
            return res.status(403).json({ error: 'Forbidden: You do not own this train.' });
        }

        const schedules = await Schedule.find({ trainId: trainId }).sort({ date: 'asc' }).lean();
        res.status(200).json(schedules);

    } catch (error) {
        console.error("Error fetching schedules:", error);
        res.status(500).json({ error: 'An internal server error occurred.' });
    }
};

const updateSchedule = async (req, res) => {
    try {
        const { scheduleId } = req.params;

        // Perform security check
        const { error, status } = await verifyScheduleOwnership(scheduleId, req.providerId);
        if (error) return res.status(status).json({ error });

        // Body should not contain trainId, as it cannot be changed.
        delete req.body.trainId;

        const updatedSchedule = await Schedule.findByIdAndUpdate(scheduleId, req.body, {
            new: true,
            runValidators: true
        });

        res.status(200).json(updatedSchedule);

    } catch (error) {
        console.error("Error updating schedule:", error);
        res.status(500).json({ error: 'An internal server error occurred.' });
    }
};

// NEW: Delete a schedule
const deleteSchedule = async (req, res) => {
    try {
        const { scheduleId } = req.params;

        // Perform security check
        const { error, status } = await verifyScheduleOwnership(scheduleId, req.providerId);
        if (error) return res.status(status).json({ error });

        await Schedule.findByIdAndDelete(scheduleId);
        res.status(200).json({ message: 'Schedule deleted successfully.' });

    } catch (error) {
        console.error("Error deleting schedule:", error);
        res.status(500).json({ error: 'An internal server error occurred.' });
    }
};


module.exports = {
  createSchedule,
  getSchedulesForTrain,
  updateSchedule,
  deleteSchedule
};