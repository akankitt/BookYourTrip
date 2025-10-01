const mongoose = require('mongoose');
const { Schema } = mongoose;

const CoachLegDetailSchema = new Schema({
  coachId: { type: String, required: true },
  seatsLeft: { type: Number, required: true },
  totalSeats: { type: Number, required: true },
  price: { type: Number, required: true }
}, { _id: false });

// The Leg schema is now simpler.
const LegSchema = new Schema({
  startStationIndex: { type: Number, required: true },
  endStationIndex: { type: Number, required: true },
  // --- CHANGE: The 'durationMinutes' field is now removed. ---
  detailsByCoach: [CoachLegDetailSchema]
}, { _id: false });

const scheduleSchema = new Schema({
  trainId: { type: Schema.Types.ObjectId, ref: 'Train', required: true },
  date: { type: Date, required: true },
  status: { type: String, enum: ['active', 'cancelled', 'deleted'], required: true },
  legs: [LegSchema],
}, { 
  timestamps: true,
  indexes: [{ fields: { trainId: 1, date: 1 }, unique: true }]
});

indexes: [{ fields: { date: 1, trainId: 1 }, unique: true }]

module.exports = mongoose.model('Schedule', scheduleSchema);