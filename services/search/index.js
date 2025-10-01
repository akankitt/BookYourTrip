require('dotenv').config({ path: __dirname + '/../../envs/search.env' });
const express = require('express');
const mongoose = require('mongoose');

const app = express();
app.use(express.json());

// Connect to MongoDB
mongoose.connect(process.env.MONGO_URI)
  .then(() => console.log('✓ Search service connected to MongoDB'))
  .catch(err => {
    console.error('✗ MongoDB connection error:', err);
    process.exit(1);
  });

// These models should already be defined in booking.js or a shared models file
const Train = mongoose.models.Train || mongoose.model('Train', new mongoose.Schema({}, { strict: false }), 'trains');
const Schedule = mongoose.models.Schedule || mongoose.model('Schedule', new mongoose.Schema({}, { strict: false }), 'schedules');

/**
 * Helper function to parse time string (HH:MM) to minutes
 */
function timeToMinutes(timeStr) {
  if (!timeStr) return null;
  const [hours, minutes] = timeStr.split(':').map(Number);
  return hours * 60 + minutes;
}

/**
 * Helper function to find stop by station code
 */
function findStop(stops, stationCode) {
  return stops.find(stop => stop.code === stationCode);
}

/**
 * Calculate journey duration between two stops
 */
function calculateJourneyDuration(fromStop, toStop) {
  if (fromStop.cumulativeMinutesFromOrigin !== undefined && 
      toStop.cumulativeMinutesFromOrigin !== undefined) {
    return toStop.cumulativeMinutesFromOrigin - fromStop.cumulativeMinutesFromOrigin;
  }
  
  // Fallback calculation if cumulative minutes not available
  const fromMinutes = timeToMinutes(fromStop.departureTime || fromStop.arrivalTime);
  const toMinutes = timeToMinutes(toStop.arrivalTime || toStop.departureTime);
  
  if (fromMinutes === null || toMinutes === null) return null;
  
  let duration = toMinutes - fromMinutes;
  
  // Add day offset difference (in minutes)
  const dayOffsetDiff = (toStop.dayOffset || 0) - (fromStop.dayOffset || 0);
  duration += dayOffsetDiff * 24 * 60;
  
  return duration > 0 ? duration : null;
}


function getAvailableSeats(schedule, fromIndex, toIndex, train) {
  // 1. Identify all the segments that constitute the requested journey.
  // A segment is part of the journey if its start is at or after the journey's start,
  // and its end is at or before the journey's end.
  const journeySegments = schedule.segments?.filter(seg => 
    seg.fromIndex >= fromIndex && seg.toIndex <= toIndex
  );

  // If no segments are found for this journey path, we can't determine availability.
  // Fallback to the train's default coach configuration.
  if (!journeySegments || journeySegments.length === 0) {
    return train.coaches?.map(coach => ({
      coachId: coach.coachId,
      seatsLeft: coach.totalSeats,
      totalSeats: coach.totalSeats
    })) || [];
  }

  // 2. Aggregate the minimum available seats for each coach across all journey segments.
  const coachSeatsMap = {};

  journeySegments.forEach(seg => {
    seg.seatsByCoach?.forEach(coach => {
      // If this is the first time we see this coach, initialize it.
      if (!coachSeatsMap[coach.coachId]) {
        coachSeatsMap[coach.coachId] = {
          coachId: coach.coachId,
          seatsLeft: coach.seatsLeft,
          totalSeats: coach.totalSeats
        };
      } else {
        // For subsequent segments, update seatsLeft with the minimum value.
        // A seat is only available if it's free through ALL segments.
        coachSeatsMap[coach.coachId].seatsLeft = Math.min(
          coachSeatsMap[coach.coachId].seatsLeft,
          coach.seatsLeft
        );
      }
    });
  });
  
  // 3. Convert the map of aggregated results back into an array.
  // If the map is empty (e.g., segments had no seat data), trigger the fallback.
  if (Object.keys(coachSeatsMap).length === 0) {
     return train.coaches?.map(coach => ({
      coachId: coach.coachId,
      seatsLeft: coach.totalSeats,
      totalSeats: coach.totalSeats
    })) || [];
  }

  return Object.values(coachSeatsMap);
}


/**
 * Format duration in human-readable format
 */
function formatDuration(minutes) {
  if (!minutes) return 'N/A';
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  return `${hours}h ${mins}m`;
}

/**
 * Main search endpoint with filters
 */
app.get('/api/search', async (req, res) => {
  try {
    const { 
      from, 
      to, 
      date,
      // Filter parameters
      acOnly,           // Show only AC coaches (true/false)
      availableOnly     // Show only trains with available seats (true/false)
    } = req.query;
    
    // Validate required parameters
    if (!from || !to || !date) {
      return res.status(400).json({
        success: false,
        error: 'Missing required parameters: from, to, and date are required',
        params: { from, to, date }
      });
    }
    
    // Validate and parse date
    const searchDate = new Date(date);
    if (isNaN(searchDate.getTime())) {
      return res.status(400).json({
        success: false,
        error: 'Invalid date format. Use YYYY-MM-DD format'
      });
    }
    
    // Set date to start of day (UTC)
    searchDate.setUTCHours(0, 0, 0, 0);
    
    const fromStation = from.toUpperCase();
    const toStation = to.toUpperCase();
    
    console.log(`Searching trains from ${fromStation} to ${toStation} on ${date}`);
    
    // Find schedules for the given date
    const schedules = await Schedule.find({
      date: searchDate,
      status: { $ne: 'cancelled' }
    }).lean();
    
    if (schedules.length === 0) {
      return res.json({
        success: true,
        count: 0,
        trains: [],
        message: 'No trains found for the selected date'
      });
    }
    
    // Get all train IDs from schedules
    const trainIds = schedules.map(s => s.trainId);
    
    // Fetch train details
    const trains = await Train.find({
      _id: { $in: trainIds }
    }).lean();
    
    // Create a map for quick train lookup
    const trainMap = {};
    trains.forEach(train => {
      trainMap[train._id.toString()] = train;
    });
    
    // Process each schedule and build result
    const results = [];
    
    for (const schedule of schedules) {
      const train = trainMap[schedule.trainId.toString()];
      
      if (!train || !train.stops || train.stops.length === 0) {
        continue;
      }
      
      // Find the from and to stops
      const fromStop = findStop(train.stops, fromStation);
      const toStop = findStop(train.stops, toStation);
      
      // Skip if train doesn't have both stations
      if (!fromStop || !toStop) {
        continue;
      }
      
      // Skip if stations are in wrong order
      if (fromStop.index >= toStop.index) {
        continue;
      }
      
      // Calculate journey duration
      const journeyDuration = calculateJourneyDuration(fromStop, toStop);
      
      // Get available seats
      const availableSeats = getAvailableSeats(
        schedule,
        fromStop.index,
        toStop.index,
        train
      );
      
      // Enrich coach info with types and prices
      let coachesWithDetails = availableSeats.map(seatInfo => {
        const trainCoach = train.coaches?.find(c => c.coachId === seatInfo.coachId);
        const priceInfo = schedule.basePrices?.find(p => p.coachId === seatInfo.coachId);
        
        return {
          coachId: seatInfo.coachId,
          type: trainCoach?.type || priceInfo?.classType || 'Unknown',
          seatsLeft: seatInfo.seatsLeft,
          totalSeats: seatInfo.totalSeats,
          price: priceInfo?.price || null
        };
      });
      
      // FILTER: AC Only
      if (acOnly === 'true') {
        coachesWithDetails = coachesWithDetails.filter(coach => 
          coach.type.toLowerCase().includes('ac')
        );
        if (coachesWithDetails.length === 0) continue;
      }
      
      // FILTER: Available seats only
      if (availableOnly === 'true') {
        coachesWithDetails = coachesWithDetails.filter(coach => 
          coach.seatsLeft > 0
        );
        if (coachesWithDetails.length === 0) continue;
      }
      
      // Build result object
      results.push({
        trainId: train._id,
        trainNumber: train.number,
        trainName: train.name,
        from: {
          stationCode: fromStation,
          departureTime: fromStop.departureTime,
          dayOffset: fromStop.dayOffset || 0
        },
        to: {
          stationCode: toStation,
          arrivalTime: toStop.arrivalTime,
          dayOffset: toStop.dayOffset || 0
        },
        journeyDuration: journeyDuration,
        journeyDurationFormatted: formatDuration(journeyDuration),
        coaches: coachesWithDetails,
        scheduleId: schedule._id,
        date: schedule.date,
        departureTimeInMinutes: timeToMinutes(fromStop.departureTime)
      });
    }
    
    // Sort by departure time (ascending)
    results.sort((a, b) => {
      const timeA = a.departureTimeInMinutes ?? Infinity;
      const timeB = b.departureTimeInMinutes ?? Infinity;
      return timeA - timeB;
    });
    
    // Remove helper fields before sending response
    results.forEach(result => {
      delete result.departureTimeInMinutes;
    });
    
    res.json({
      success: true,
      count: results.length,
      searchParams: {
        from: fromStation,
        to: toStation,
        date: searchDate.toISOString().split('T')[0]
      },
      filters: {
        acOnly: acOnly === 'true',
        availableOnly: availableOnly === 'true'
      },
      trains: results
    });
    
  } catch (error) {
    console.error('Search error:', error);
    res.status(500).json({
      success: false,
      error: 'Internal server error while searching trains',
      message: error.message
    });
  }
});

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    service: 'train-search',
    timestamp: new Date().toISOString()
  });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({
    success: false,
    error: 'Endpoint not found'
  });
});

// Global error handler
app.use((err, req, res, next) => {
  console.error('Unhandled error:', err);
  res.status(500).json({
    success: false,
    error: 'Internal server error',
    message: err.message
  });
});

const PORT = process.env.PORT || 5005;
app.listen(PORT, () => {
  console.log(`✓ Train search service running on port ${PORT}`);
});