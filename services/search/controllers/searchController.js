const Train = require('../models/trainModel');
const Schedule = require('../models/scheduleModel');
const axios = require('axios'); // For calling the pricing service

// Helper to calculate total duration in minutes
const calculateDuration = (fromStop, toStop) => {
    const timeToMinutes = (time) => time ? parseInt(time.split(':')[0]) * 60 + parseInt(time.split(':')[1]) : 0;
    const startMinutes = (fromStop.dayOffset * 1440) + timeToMinutes(fromStop.departureTime || fromStop.arrivalTime);
    const endMinutes = (toStop.dayOffset * 1440) + timeToMinutes(toStop.arrivalTime);
    return endMinutes - startMinutes;
};

exports.findJourneys = async (req, res) => {
    const { from, to, date } = req.query;
    if (!from || !to || !date) {
        return res.status(400).json({ error: 'Missing required parameters: from, to, date.' });
    }

    try {
        const searchDate = new Date(date);
        searchDate.setUTCHours(0, 0, 0, 0);

        // --- STEP 1: EFFICIENTLY FIND CANDIDATE TRAINS ---
        // Use the new index on 'stops.code' to find trains that stop at BOTH stations.
        const candidateTrains = await Train.find({
            'stops.code': from,
            'stops.code': to
        }).lean();

        if (candidateTrains.length === 0) {
            return res.json({ count: 0, trains: [] });
        }
        
        // --- STEP 2: FIND SCHEDULES FOR ONLY THOSE TRAINS ON THE GIVEN DATE ---
        const trainIds = candidateTrains.map(t => t._id);
        const schedules = await Schedule.find({
            trainId: { $in: trainIds },
            date: searchDate,
            status: 'active'
        }).lean();
        
        // Create a map for quick schedule lookup
        const scheduleMap = new Map(schedules.map(s => [s.trainId.toString(), s]));

        const results = [];

        // --- STEP 3: PROCESS AND FILTER RESULTS IN MEMORY ---
        for (const train of candidateTrains) {
            const schedule = scheduleMap.get(train._id.toString());
            if (!schedule) continue; // No schedule for this train on this date

            const fromStop = train.stops.find(s => s.code === from);
            const toStop = train.stops.find(s => s.code === to);

            // Ensure the journey is in the correct direction
            if (!fromStop || !toStop || fromStop.index >= toStop.index) {
                continue;
            }

            // Get all the legs that make up this specific journey
            const relevantLegs = schedule.legs.filter(leg => 
                leg.startStationIndex >= fromStop.index && leg.endStationIndex <= toStop.index
            );
            
            // If the number of legs doesn't match the required stops, it's an invalid path.
            if (relevantLegs.length !== (toStop.index - fromStop.index)) {
                continue;
            }

            const journeyCoaches = [];

            // For each coach type on the train...
            for (const coach of train.coaches) {
                let minSeats = Infinity;
                let totalPrice = 0;

                // ...check its availability and price across all legs of the journey.
                for (const leg of relevantLegs) {
                    const coachDetail = leg.detailsByCoach.find(d => d.coachId === coach.coachId);
                    if (!coachDetail) {
                        minSeats = 0; // If any leg is missing the coach, it's unavailable.
                        break;
                    }
                    minSeats = Math.min(minSeats, coachDetail.seatsLeft);
                    totalPrice += coachDetail.price;
                }
                
                if (minSeats > 0) {
                    journeyCoaches.push({
                        coachId: coach.coachId,
                        type: coach.type,
                        seatsAvailable: minSeats,
                        basePrice: totalPrice,
                    });
                }
            }
            
            // If there are any available coaches for this journey, add it to the results.
            if (journeyCoaches.length > 0) {
                results.push({
                    trainId: train._id,
                    scheduleId: schedule._id,
                    trainNumber: train.number,
                    trainName: train.name,
                    from: {
                        code: fromStop.code,
                        departureTime: fromStop.departureTime,
                    },
                    to: {
                        code: toStop.code,
                        arrivalTime: toStop.arrivalTime,
                    },
                    durationMinutes: calculateDuration(fromStop, toStop),
                    coaches: journeyCoaches,
                });
            }
        }

        res.status(200).json({
            count: results.length,
            trains: results.sort((a,b) => a.from.departureTime.localeCompare(b.from.departureTime)) // Sort by departure time
        });

    } catch (error) {
        console.error('Search error:', error);
        res.status(500).json({ error: 'Internal server error during search.' });
    }
};

// This function can be a simple proxy to the pricing service
exports.getDynamicPrice = async (req, res) => {
    try {
        const response = await axios.post(`${process.env.PRICING_SERVICE_URL}/calculate-price`, req.body, {
            headers: { 'x-internal-secret': process.env.INTERNAL_API_SECRET }
        });
        res.status(200).json(response.data);
    } catch (error) {
        res.status(error.response?.status || 500).json(error.response?.data || { error: 'Failed to fetch dynamic price.' });
    }
};