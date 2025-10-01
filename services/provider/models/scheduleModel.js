const mongoose = require('mongoose');
const { Schema } = mongoose;

// This schema is renamed to reflect its new, richer purpose.
// It now contains all details for a specific coach on a specific leg.
const CoachLegDetailSchema = new Schema({
  coachId: { type: String, required: true },
  seatsLeft: { type: Number, required: true },
  totalSeats: { type: Number, required: true },
  price: { type: Number, required: true } // <-- CHANGE: Price is now here.
}, { _id: false });

// The leg schema now uses the new, more detailed sub-document.
const LegSchema = new Schema({
  startStationIndex: { type: Number, required: true },
  endStationIndex: { type: Number, required: true },
  durationMinutes: { type: Number, required: true },
  detailsByCoach: [CoachLegDetailSchema] // <-- CHANGE: Renamed from 'availability' for clarity.
}, { _id: false });

// The main, refactored Schedule Schema
const scheduleSchema = new Schema({
  trainId: {
    type: Schema.Types.ObjectId,
    ref: 'Train',
    required: true
  },
  date: {
    type: Date,
    required: true
  },
  status: {
    type: String,
    enum: ['active', 'cancelled', 'deleted'],
    required: true
  },
  legs: [LegSchema],
  // --- CHANGE: The entire `basePricesByLeg` array is now removed. ---
}, { 
  timestamps: true,
  indexes: [{ fields: { trainId: 1, date: 1 }, unique: true }]
});

// The old LegPriceSchema is now obsolete and has been removed.

module.exports = mongoose.model('Schedule', scheduleSchema);