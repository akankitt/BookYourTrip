const Train = require('../models/trainModel');
const Schedule = require('../models/scheduleModel');
const axios = require('axios'); // For the pricing proxy endpoint

// --- Helper Functions (Preserved from your old code) ---
const timeToMinutes = (time) => time ? parseInt(time.split(':')[0]) * 60 + parseInt(time.split(':')[1]) : 0;

const formatDuration = (minutes) => {
    if (!minutes || minutes < 0) return 'N/A';
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return `${hours}h ${mins}m`;
};

const calculateDuration = (fromStop, toStop) => {
    const startMinutes = ((fromStop.dayOffset || 0) * 1440) + timeToMinutes(fromStop.departureTime || fromStop.arrivalTime);
    const endMinutes = ((toStop.dayOffset || 0) * 1440) + timeToMinutes(toStop.arrivalTime || toStop.departureTime);
    return endMinutes - startMinutes;
};

// --- The New, Enhanced Search Controller ---
exports.findJourneys = async (req, res) => {
    try {
        const { from, to, date, dateRange, acOnly, availableOnly, sortBy = 'departure', sortOrder = 'asc' } = req.query;

        if (!from || !to || !date) {
            return res.status(400).json({ success: false, error: 'Missing required parameters: from, to, date.' });
        }
        
        // --- 1. DEFINE THE DATE RANGE FOR THE QUERY ---
        const centralDate = new Date(date);
        centralDate.setUTCHours(0, 0, 0, 0);
        if (isNaN(centralDate.getTime())) {
            return res.status(400).json({ success: false, error: 'Invalid date format. Use YYYY-MM-DD.' });
        }

        const range = parseInt(dateRange, 10) || 0;
        const startDate = new Date(centralDate);
        startDate.setUTCDate(centralDate.getUTCDate() - range);
        const endDate = new Date(centralDate);
        endDate.setUTCDate(centralDate.getUTCDate() + range);
        endDate.setUTCHours(23, 59, 59, 999);

        // --- 2. EFFICIENTLY FIND CANDIDATE TRAINS ---
        const candidateTrains = await Train.find({
            'stops.code': from.toUpperCase(),
            'stops.code': to.toUpperCase()
        }).lean();

        if (candidateTrains.length === 0) {
            return res.json({ success: true, resultsByDate: {} });
        }
        
        // --- 3. FIND ALL SCHEDULES WITHIN THE ENTIRE DATE RANGE ---
        const trainIds = candidateTrains.map(t => t._id);
        const schedulesInRange = await Schedule.find({
            trainId: { $in: trainIds },
            date: { $gte: startDate, $lte: endDate },
            status: 'active'
        }).lean();
        
        const trainMap = new Map(candidateTrains.map(t => [t._id.toString(), t]));
        const resultsByDate = {};

        // --- 4. PROCESS THE ENTIRE DATASET AND GROUP BY DATE ---
        for (const schedule of schedulesInRange) {
            const train = trainMap.get(schedule.trainId.toString());
            if (!train) continue;

            const fromStop = train.stops.find(s => s.code === from.toUpperCase());
            const toStop = train.stops.find(s => s.code === to.toUpperCase());

            if (!fromStop || !toStop || fromStop.index >= toStop.index) continue;
            
            const relevantLegs = schedule.legs.filter(leg => 
                leg.startStationIndex >= fromStop.index && leg.endStationIndex <= toStop.index
            );
            
            if (relevantLegs.length !== (toStop.index - fromStop.index)) continue;
            
            let journeyCoaches = [];
            for (const coach of train.coaches) {
                let minSeats = Infinity;
                let totalPrice = 0;
                let isCoachAvailable = true;

                for (const leg of relevantLegs) {
                    const coachDetail = leg.detailsByCoach.find(d => d.coachId === coach.coachId);
                    if (!coachDetail) {
                        isCoachAvailable = false;
                        break;
                    }
                    minSeats = Math.min(minSeats, coachDetail.seatsLeft);
                    totalPrice += coachDetail.price;
                }
                
                if (isCoachAvailable) {
                    journeyCoaches.push({
                        coachId: coach.coachId,
                        type: coach.type,
                        seatsLeft: minSeats,
                        totalSeats: coach.totalSeats,
                        price: totalPrice,
                    });
                }
            }
            
            // Apply filters from the old code
            if (acOnly === 'true') {
                journeyCoaches = journeyCoaches.filter(c => c.type.toLowerCase().includes('ac'));
            }
            if (availableOnly === 'true') {
                journeyCoaches = journeyCoaches.filter(c => c.seatsLeft > 0);
            }

            if (journeyCoaches.length > 0) {
                const journeyDate = schedule.date.toISOString().split('T')[0];
                if (!resultsByDate[journeyDate]) {
                    resultsByDate[journeyDate] = [];
                }

                const journeyDuration = calculateDuration(fromStop, toStop);
                resultsByDate[journeyDate].push({
                    trainId: train._id,
                    scheduleId: schedule._id,
                    trainNumber: train.number,
                    trainName: train.name,
                    from: { stationCode: fromStop.code, departureTime: fromStop.departureTime, dayOffset: fromStop.dayOffset || 0 },
                    to: { stationCode: toStop.code, arrivalTime: toStop.arrivalTime, dayOffset: toStop.dayOffset || 0 },
                    journeyDuration: journeyDuration,
                    journeyDurationFormatted: formatDuration(journeyDuration),
                    coaches: journeyCoaches,
                });
            }
        }
        
        // --- NEW: DYNAMIC SORTING LOGIC ---
        const getMinPrice = (train) => {
            if (!train.coaches || train.coaches.length === 0) return Infinity;
            const prices = train.coaches.map(c => c.price).filter(p => p !== null);
            return prices.length > 0 ? Math.min(...prices) : Infinity;
        };

        for (const date in resultsByDate) {
            resultsByDate[date].sort((a, b) => {
                let comparison = 0;
                switch (sortBy) {
                    case 'arrival':
                        comparison = a.to.arrivalTime.localeCompare(b.to.arrivalTime);
                        break;
                    case 'duration':
                        comparison = a.journeyDuration - b.journeyDuration;
                        break;
                    case 'price':
                        const priceA = getMinPrice(a);
                        const priceB = getMinPrice(b);
                        comparison = priceA - priceB;
                        break;
                    case 'departure':
                    default:
                        comparison = a.from.departureTime.localeCompare(b.from.departureTime);
                        break;
                }
                // Apply sort order
                return sortOrder === 'asc' ? comparison : -comparison;
            });
        }

        res.status(200).json({
            success: true,
            searchParams: { from: from.toUpperCase(), to: to.toUpperCase(), date: date },
            filters: { acOnly: acOnly === 'true', availableOnly: availableOnly === 'true' },
            resultsByDate: resultsByDate
        });

    } catch (error) {
        console.error('Search error:', error);
        res.status(500).json({ success: false, error: 'Internal server error.' });
    }
};

//proxy to the pricing service.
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