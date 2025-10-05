const mongoose = require('mongoose');
const { Schema } = mongoose;

const scheduleSchema = new Schema({
  date: Date,
  legs: [{
    startStationIndex: Number,
    endStationIndex: Number,
    detailsByCoach: [{ coachId: String, seatsLeft: Number, totalSeats: Number, price: Number }]
  }]
});

// The third argument explicitly tells Mongoose which collection to use.
module.exports = mongoose.model('Schedule', scheduleSchema, 'schedules');