require('dotenv').config({ path: __dirname + '/../../envs/provider.env' });
const express = require('express');
const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');  
const { Schema } = mongoose;


const app = express();
app.use(express.json());

mongoose.connect(process.env.MONGO_URI).then(()=>console.log('provider mongo'));

// JWT middleware for provider-only endpoints
const JWT_SECRET = process.env.JWT_SECRET || 'devsecret';

// Verifies token and ensures role === 'provider'
function verifyProvider(req, res, next) {
  const auth = req.headers['authorization'] || req.headers['Authorization'];
  if (!auth) return res.status(401).json({ error: 'No token provided' });

  const parts = auth.split(' ');
  if (parts.length !== 2 || parts[0] !== 'Bearer') {
    return res.status(401).json({ error: 'Malformed authorization header' });
  }

  const token = parts[1];
  try {
    const payload = jwt.verify(token, JWT_SECRET);
    if (!payload || payload.role !== 'provider') {
      return res.status(403).json({ error: 'Forbidden — not a provider' });
    }
    // attach user info for downstream use
    req.userId = payload.userId || payload.providerId || payload.userId;
    req.userRole = payload.role;
    next();
  } catch (err) {
    return res.status(401).json({ error: 'Invalid or expired token' });
  }
}


// This schema is for the 'stations' collection.
const stationSchema = new mongoose.Schema({
  code: {
    type: String,
    unique: true,
    required: true
  },
  name: {
    type: String,
    required: true
  },
  city: {
    type: String,
    required: true
  },
  timezone: {
    type: String,
    required: true
  },
  zone: {
    type: String,
    required: true,
    enum: ["North", "South", "Central", "East", "West", "North-East"]
  }
});

const Station = mongoose.model('Station', stationSchema, 'stations');

const stopSchema = new mongoose.Schema({
  index: { type: Number, required: true },
  code: {
    type: String, // The field type is still a String
    ref: 'stations', // Mongoose will look for a model named 'Station'
    required: true
  },
  arrivalTime: { type: String, default: null },
  departureTime: { type: String, default: null }, // Changed: not required for last stop
  dayOffset: { type: Number, required: true },
  distanceKm: { type: Number },
  cumulativeMinutesFromOrigin: { type: Number }
});

const coachSchema = new mongoose.Schema({
  coachId: { type: String, required: true },
  type: { type: String, required: true },
  totalSeats: { type: Number, required: true }
});

const trainSchema = new mongoose.Schema(
  {
    providerId: {
      type: Schema.Types.ObjectId,
      ref: 'Provider', // Assuming you have a 'Provider' model
      required: true
    },
    name: { type: String, required: true },
    number: { type: String, required: true, unique: true },
    startStationCode: { type: String, required: true },
    endStationCode: { type: String, required: true },
    stops: [stopSchema], // An array of documents that adhere to the stopSchema
    coaches: [coachSchema], // An array of documents that adhere to the coachSchema
    attributes: {
      AC: { type: Boolean },
      sleeper: { type: Boolean }
    }
  },
  {
    timestamps: true // Automatically adds createdAt and updatedAt fields
  }
);

trainSchema.pre('save', async function(next) {
  const train = this;
  const uniqueCodes = [...new Set(train.stops.map(stop => stop.code))];

  // Find all stations that match the codes from the stops array.
  const stations = await Station.find({ code: { $in: uniqueCodes } });

  // If the number of found stations does not equal the number of unique codes,
  // it means one or more station codes are invalid.
  if (stations.length !== uniqueCodes.length) {
    const foundCodes = stations.map(station => station.code);
    const missingCodes = uniqueCodes.filter(code => !foundCodes.includes(code));
    return next(new Error(`Invalid station codes found: ${missingCodes.join(', ')}`));
  }

  next();
});

// --- 5. Compile and Export the Final Model ---
// This model will be used in your Express routes.
const Train = mongoose.model('Train', trainSchema);

// Schema for the 'seatsByCoach' array
const seatsByCoachSchema = new Schema({
  coachId: {
    type: String,
    required: true
  },
  seatsLeft: {
    type: Number,
    required: true
  },
  totalSeats: {
    type: Number,
    required: true
  }
});

// Schema for the 'segments' array
const segmentSchema = new Schema({
  fromIndex: {
    type: Number,
    required: true
  },
  toIndex: {
    type: Number,
    required: true
  },
  durationMinutes: {
    type: Number,
    required: true
  },
  seatsByCoach: [seatsByCoachSchema]
});

// Schema for the 'basePrices' array
const basePriceSchema = new Schema({
  coachId: {
    type: String,
    required: true
  },
  classType: {
    type: String,
    required: true
  },
  price: {
    type: Number,
    required: true
  }
});

// --- 2. Define the Main Schedule Schema ---

const scheduleSchema = new Schema({
  trainId: {
    type: Schema.Types.ObjectId,
    ref: 'Train', // This is a reference to the 'trains' collection
    required: true
  },
  date: {
    type: Date,
    required: true
  },
  status: {
    type: String,
    enum: ['active', 'cancelled', 'deleted'], // Restricts status to these values
    required: true
  },
  segments: [segmentSchema],
  basePrices: [basePriceSchema]
}, {
  timestamps: true // Adds createdAt and updatedAt fields automatically
});

// --- 3. Create and Export the Model ---
const Schedule = mongoose.model('Schedule', scheduleSchema);

// Routes with error handling
app.post('/trains', verifyProvider, async (req, res) => {
  try {
    // Force providerId to be the logged-in provider's id
    // (prevents someone from creating trains for other providers)
    req.body.providerId = req.userId;

    const train = await Train.create(req.body);
    res.json(train);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});


app.post('/schedules', async (req, res) => {
  try {
    const schedule = await Schedule.create(req.body);
    res.json(schedule);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

app.get('/trains/:id', async (req, res) => {
  try {
    const train = await Train.findById(req.params.id);
    if (!train) {
      return res.status(404).json({ error: 'Train not found' });
    }
    res.json(train);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

app.listen(process.env.PORT || 5004, ()=>console.log('provider up', process.env.PORT||5004));