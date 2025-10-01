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
  } catch (error) { res.status(400).json({ error: error.message }); }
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
    if (!train) return res.status(404).json({ error: 'Train not found' });
    if (train.providerId.toString() !== providerId) {
      return res.status(403).json({ error: 'Forbidden: You do not own this train.' });
    }
    delete req.body.providerId;
    const updatedTrain = await Train.findByIdAndUpdate(req.params.id, req.body, { new: true });
    res.status(200).json(updatedTrain);
  } catch (error) { res.status(400).json({ error: error.message }); }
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