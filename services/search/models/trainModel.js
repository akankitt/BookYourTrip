const mongoose = require('mongoose');
const { Schema } = mongoose;
// Define the schema for the data we actually need for a search.
const trainSchema = new Schema({
  number: String,
  name: String,
  startStationCode: String,
  endStationCode: String,
  stops: [{ index: Number, code: String, arrivalTime: String, departureTime: String, dayOffset: Number }],
  coaches: [{ coachId: String, type: String, totalSeats: Number }]
});
module.exports = mongoose.model('Train', trainSchema, 'trains');