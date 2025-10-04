const mongoose = require('mongoose');
const { Schema } = mongoose;

const trainSchema = new Schema({
  stops: [{ index: Number, arrivalTime: String, departureTime: String, dayOffset: Number, code: String }]
});

module.exports = mongoose.model('Train', trainSchema, 'trains');