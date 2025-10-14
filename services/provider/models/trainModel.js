const mongoose = require('mongoose');
const Station = require('./stationModel.js');
const { Schema } = mongoose;

const stopSchema = new Schema({
  index: { type: Number, required: true },
  code: { type: String, ref: 'stations', required: true },
  arrivalTime: { type: String, default: null },
  departureTime: { type: String, default: null },
  dayOffset: { type: Number, required: true },
  distanceKm: { type: Number },
}, { _id: false });

const coachSchema = new Schema({
  coachId: { type: String, required: true },
  type: { type: String, required: true },
  totalSeats: { type: Number, required: true }
}, { _id: false });

const trainSchema = new Schema({
  providerId: { type: Schema.Types.ObjectId, ref: 'Provider', required: true },
  name: { type: String, required: true },
  number: { type: String, required: true, unique: true },
  startStationCode: { type: String, required: true },
  endStationCode: { type: String, required: true },
  stops: [stopSchema],
  coaches: [coachSchema],
  attributes: { AC: { type: Boolean }, sleeper: { type: Boolean } }
}, { timestamps: true });

// Pre-save hook (This is fine, no changes needed here)
trainSchema.pre('save', async function(next) {

  // --- NEW SANITIZATION LOGIC ---
  // This logic runs before every save to ensure data integrity.
  if (this.stops && this.stops.length > 0) {
    // Force the first stop's arrival time to be null.
    this.stops[0].arrivalTime = null;
    
    // Force the last stop's departure time to be null.
    this.stops[this.stops.length - 1].departureTime = null;

    // Additionally, clean up any empty strings to be null for consistency
     this.stops.forEach(stop => {
        if (stop.arrivalTime === "") stop.arrivalTime = null;
        if (stop.departureTime === "") stop.departureTime = null;
    });
  }

  // --- END OF SANITIZATION LOGIC ---
  if (!this.isModified('stops')) return next();
  // ... rest of the hook
  const uniqueCodes = [...new Set(this.stops.map(stop => stop.code))];
  const stations = await Station.find({ code: { $in: uniqueCodes } }).select('code');

  if (stations.length !== uniqueCodes.length) {
    const foundCodes = stations.map(station => station.code);
    const missingCodes = uniqueCodes.filter(code => !foundCodes.includes(code));
    return next(new Error(`Invalid or non-existent station codes found: ${missingCodes.join(', ')}`));
  }
  next();
});

// Pre-hook for cascading delete of schedules when a train is deleted
trainSchema.pre('deleteOne', { document: true, query: false }, async function (next) {
  try {
    // 2. CHANGE this line to get the model directly from mongoose
    const Schedule = mongoose.model('Schedule');
    await Schedule.deleteMany({ trainId: this._id });
    next();
  } catch (error) {
    next(error);
  }
});


trainSchema.index({ 'stops.code': 1 });

module.exports = mongoose.model('Train', trainSchema);