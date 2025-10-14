const mongoose = require('mongoose');
const { Schema } = mongoose;

const CoachLegDetailSchema = new Schema({
  coachId: { type: String, required: true },
  seatsLeft: { type: Number, required: true },
  totalSeats: { type: Number, required: true },
  // CHANGE: Added a 'min' validator for data integrity at the database level.
  price: { 
    type: Number, 
    required: true,
    min: [0, 'Price cannot be negative.'] // Or use 0.01 if price must be positive.
  }
}, { _id: false });

const LegSchema = new Schema({
  startStationIndex: { type: Number, required: true },
  endStationIndex: { type: Number, required: true },
  detailsByCoach: [CoachLegDetailSchema]
}, { _id: false });

const scheduleSchema = new Schema({
  trainId: { type: Schema.Types.ObjectId, ref: 'Train', required: true },
  date: { type: Date, required: true },
  status: { 
    type: String, 
    enum: ['active', 'cancelled', 'deleted'], 
    required: true,
    // CHANGE: Added a default value.
    default: 'active'
  },
  legs: [LegSchema],
}, { 
  timestamps: true 
});

// It ensures you can't create two schedules for the same train on the same date.
// This single line replaces the two 'indexes' properties you had.
scheduleSchema.index({ trainId: 1, date: 1 }, { unique: true });

module.exports = mongoose.model('Schedule', scheduleSchema);