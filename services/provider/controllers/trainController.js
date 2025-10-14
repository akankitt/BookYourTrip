// controllers/trainController.js

const Train = require('../models/trainModel.js');

// Helper to get user info from the trusted header
const getProviderIdFromHeader = (req) => {
    const userInfo = JSON.parse(req.headers['x-user-info']);
    return userInfo.userId;
};

const createTrain = async (req, res) => {
  try {
    req.body.providerId = getProviderIdFromHeader(req);
    const train = await Train.create(req.body);
    res.status(201).json(train);
  } catch (error) {
    // MODIFIED: Add specific handling for duplicate train numbers
    if (error.code === 11000 && error.keyPattern && error.keyPattern.number) {
      return res.status(409).json({ error: `A train with number '${error.keyValue.number}' already exists.` });
    }
    // The pre-save hook error from the model will be caught here
    res.status(400).json({ error: error.message });
    console.error('Error creating train:', error);
  }
};

const getMyTrains = async (req, res) => {
  try {
    const providerId = getProviderIdFromHeader(req);
    const trains = await Train.find({ providerId: providerId });
    res.status(200).json(trains);
  } catch (error) { res.status(500).json({ error: 'Error fetching trains.' }); }
};

const getTrainById = async (req, res) => {
  try {
    const providerId = getProviderIdFromHeader(req);
    const train = await Train.findById(req.params.id);
    if (!train) return res.status(404).json({ error: 'Train not found' });
    if (train.providerId.toString() !== providerId) {
      return res.status(403).json({ error: 'Forbidden: You do not own this train.' });
    }
    res.status(200).json(train);
  } catch (error) { res.status(500).json({ error: 'Error fetching train.' }); }
};

const updateTrain = async (req, res) => {
  try {
    const providerId = getProviderIdFromHeader(req);
    const train = await Train.findById(req.params.id);

    if (!train) {
      return res.status(404).json({ error: 'Train not found' });
    }
    if (train.providerId.toString() !== providerId) {
      return res.status(403).json({ error: 'Forbidden: You do not own this train.' });
    }

    // --- NEW VALIDATION LOGIC ---
    // Rule: Forbid changing the origin and destination stations.
    if (req.body.startStationCode && req.body.startStationCode !== train.startStationCode) {
      return res.status(400).json({ error: 'Changing the origin station (startStationCode) is not permitted.' });
    }
    if (req.body.endStationCode && req.body.endStationCode !== train.endStationCode) {
      return res.status(400).json({ error: 'Changing the destination station (endStationCode) is not permitted.' });
    }
    // --- END OF NEW LOGIC ---

    // Clean the request body to prevent changing ownership or protected fields
    delete req.body.providerId;
    delete req.body.startStationCode;
    delete req.body.endStationCode;

    // Update the document in memory
    Object.assign(train, req.body);

    // Save the document. This will trigger the pre('save') hook in the model.
    const updatedTrain = await train.save();

    res.status(200).json(updatedTrain);
  } catch (error) {
    // This will now catch errors from the pre-save hook (e.g., invalid station codes)
    // as well as duplicate train number errors.
    if (error.code === 11000 && error.keyPattern && error.keyPattern.number) {
      return res.status(409).json({ error: `A train with number '${error.keyValue.number}' already exists.` });
    }
    res.status(400).json({ error: error.message });
  }
};

const deleteTrain = async (req, res) => {
  try {
    const providerId = getProviderIdFromHeader(req);
    const train = await Train.findById(req.params.id);
    if (!train) return res.status(404).json({ error: 'Train not found' });
    if (train.providerId.toString() !== providerId) {
      return res.status(403).json({ error: 'Forbidden: You do not own this train.' });
    }
    await train.deleteOne();
    res.status(200).json({ message: 'Train deleted successfully.' });
  } catch (error) { res.status(500).json({ error: 'Error deleting train.' }); }
};

module.exports = { createTrain, getMyTrains, getTrainById, updateTrain, deleteTrain };