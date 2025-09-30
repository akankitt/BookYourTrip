// models/stationModel.js
const mongoose = require('mongoose');

const stationSchema = new mongoose.Schema({
  code: { type: String, unique: true, required: true },
  name: { type: String, required: true },
  city: { type: String, required: true },
  timezone: { type: String, required: true },
  zone: { type: String, required: true, enum: ["North", "South", "Central", "East", "West", "North-East"] }
});

module.exports = mongoose.model('Station', stationSchema, 'stations');