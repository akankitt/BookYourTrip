const mongoose = require('mongoose');
const { Schema } = mongoose;
const scheduleSchema = new Schema({
  trainId: { type: Schema.Types.ObjectId, ref: 'Train' },
  date: Date,
  legs: [{
    startStationIndex: Number,
    endStationIndex: Number,
    detailsByCoach: [{ coachId: String, seatsLeft: Number, price: Number }]
  }]
});
module.exports = mongoose.model('Schedule', scheduleSchema, 'schedules');