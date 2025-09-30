// models/scheduleModel.js
const mongoose = require('mongoose');
const { Schema } = mongoose;

const seatsByCoachSchema = new Schema({
  coachId: { type: String, required: true },
  seatsLeft: { type: Number, required: true },
  totalSeats: { type: Number, required: true }
});

const segmentSchema = new Schema({
  fromIndex: { type: Number, required: true },
  toIndex: { type: Number, required: true },
  durationMinutes: { type: Number, required: true },
  seatsByCoach: [seatsByCoachSchema]
});

const basePriceSchema = new Schema({
  coachId: { type: String, required: true },
  classType: { type: String, required: true },
  price: { type: Number, required: true }
});

const scheduleSchema = new Schema({
  trainId: { type: Schema.Types.ObjectId, ref: 'Train', required: true },
  date: { type: Date, required: true },
  status: { type: String, enum: ['active', 'cancelled', 'deleted'], required: true },
  segments: [segmentSchema],
  basePrices: [basePriceSchema]
}, { timestamps: true });

module.exports = mongoose.model('Schedule', scheduleSchema);