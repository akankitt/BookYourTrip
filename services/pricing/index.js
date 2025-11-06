require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const morgan = require('morgan');
const { calculateDynamicPrice } = require('./services/pricingEngine.js'); // Import the brain

// ====================================================================
// 1. SERVER SETUP & DATABASE
// ====================================================================
const app = express();
app.use(morgan('dev'));
app.use(express.json());

mongoose.connect(process.env.MONGO_URI)
  .then(() => console.log('✓ Pricing service connected to MongoDB'))
  .catch(err => {
    console.error('✗ MongoDB connection error:', err);
    process.exit(1);
  });

// ====================================================================
// 1.5. HEALTH CHECK (BEFORE SECURITY MIDDLEWARE)
// ====================================================================
app.get('/health', (req, res) => res.status(200).json({ status: 'UP' }));

// ====================================================================
// 2. SECURITY MIDDLEWARE
// ====================================================================
app.use((req, res, next) => {
    const secret = req.headers['x-internal-secret'];
    if (!secret || secret !== process.env.INTERNAL_API_SECRET) {
        return res.status(403).json({ error: 'Forbidden: Unauthorized internal access.' });
    }
    next();
});

// ====================================================================
// 3. "SHADOW" MONGOOSE MODELS
// ====================================================================
const { Schema } = mongoose;

const trainSchema = new Schema({
  stops: [{ index: Number, departureTime: String, dayOffset: Number }]
});
const Train = mongoose.model('Train', trainSchema, 'trains');

const scheduleSchema = new Schema({
  trainId: { type: Schema.Types.ObjectId, ref: 'Train' },
  date: Date,
  legs: [{
    startStationIndex: Number,
    endStationIndex: Number,
    detailsByCoach: [{ coachId: String, seatsLeft: Number, totalSeats: Number, price: Number }]
  }]
});
const Schedule = mongoose.model('Schedule', scheduleSchema, 'schedules');

// ====================================================================
// 4. CONTROLLER & ROUTE
// ====================================================================
app.post('/calculate-price', async (req, res) => {
    const { scheduleId, fromIndex, toIndex, coachId } = req.body;

    if (!scheduleId || fromIndex === undefined || toIndex === undefined || !coachId) {
        return res.status(400).json({ error: 'Missing required parameters.' });
    }

    try {
        // --- 1. Fetch data in parallel for efficiency ---
        const [schedule, train] = await Promise.all([
            Schedule.findById(scheduleId).lean(),
            Train.findOne({ 'schedules': scheduleId }).lean() // Assuming scheduleId is in train, let's adjust this
        ]);
        
        // Let's correct the train fetch logic, it should be based on schedule.trainId
        const fetchedSchedule = await Schedule.findById(scheduleId).lean();
        if (!fetchedSchedule) return res.status(404).json({ error: 'Schedule not found.' });
        
        const fetchedTrain = await Train.findById(fetchedSchedule.trainId).lean();
        if (!fetchedTrain) return res.status(404).json({ error: 'Associated train not found.' });

        // --- 2. Aggregate journey-specific data ---
        const relevantLegs = fetchedSchedule.legs.filter(leg => 
            leg.startStationIndex >= fromIndex && leg.endStationIndex <= toIndex
        );

        if (relevantLegs.length !== (toIndex - fromIndex)) {
            return res.status(400).json({ error: 'Invalid journey indices provided.' });
        }

        let basePrice = 0;
        let minSeatsLeft = Infinity;
        let totalSeats = 0;
        
        for (const leg of relevantLegs) {
            const coachDetail = leg.detailsByCoach.find(d => d.coachId === coachId);
            if (!coachDetail) return res.status(404).json({ error: `Pricing for coach ${coachId} not found.` });
            basePrice += coachDetail.price;
            minSeatsLeft = Math.min(minSeatsLeft, coachDetail.seatsLeft);
            totalSeats = coachDetail.totalSeats;
        }
        
        // --- 3. Calculate exact departure time ---
        const departureStop = fetchedTrain.stops.find(s => s.index === fromIndex);
        if (!departureStop) return res.status(400).json({ error: 'Departure stop index not found on train.' });

        const departureDateTime = new Date(fetchedSchedule.date);
        const [hours, minutes] = departureStop.departureTime.split(':').map(Number);
        departureDateTime.setUTCHours(hours, minutes, 0, 0);
        departureDateTime.setUTCDate(departureDateTime.getUTCDate() + (departureStop.dayOffset || 0));

        // --- 4. Call the pricing engine ---
        const pricingResult = calculateDynamicPrice({
            basePrice,
            seatsLeft: minSeatsLeft,
            totalSeats,
            departureDateTime
        });
        
        res.status(200).json(pricingResult);

    } catch (error) {
        console.error("Pricing calculation error:", error);
        res.status(500).json({ error: "An internal server error occurred." });
    }
});

// ====================================================================
// 5. START SERVER
// ====================================================================
const PORT = process.env.PORT || 5010;
app.listen(PORT, () => console.log(`✓ Pricing service running on port ${PORT}`));