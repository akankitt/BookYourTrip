const { body, param } = require('express-validator');
const Train = require('../models/trainModel.js'); // We need the Train model for validation

const validateMongoIdInParams = [
  param('scheduleId').isMongoId().withMessage('A valid scheduleId is required in the URL.'),
];

const validateTrainIdInParams = [
  param('trainId').isMongoId().withMessage('A valid trainId is required in the URL.'),
];

// Custom validator to check if the date is in the future
const isFutureDate = (value) => {
  const scheduleDate = new Date(value);
  const today = new Date();
  today.setHours(0, 0, 0, 0); // Set to the beginning of today
  
  if (scheduleDate <= today) {
    throw new Error('Schedule date must be in the future.');
  }
  return true;
};

// Main async custom validator to check consistency between schedule and train
const validateLegsAndCoaches = async (legs, { req }) => {
  const { trainId } = req.body;
  const train = await Train.findById(trainId).lean();

  if (!train) {
    throw new Error('The specified trainId does not exist.');
  }

  // 1. Check if number of legs is correct (train stops - 1)
  const expectedNumberOfLegs = train.stops.length - 1;
  if (legs.length !== expectedNumberOfLegs) {
    throw new Error(`Invalid number of legs. Expected ${expectedNumberOfLegs} for this train, but got ${legs.length}.`);
  }

  const trainCoachIds = new Set(train.coaches.map(c => c.coachId));

  // 2. Loop through each leg to validate its structure
  for (let i = 0; i < legs.length; i++) {
    const leg = legs[i];
    const legIndex = i;

    // 2a. Check if leg indices are sequential (0->1, 1->2, etc.)
    if (leg.startStationIndex !== legIndex || leg.endStationIndex !== legIndex + 1) {
      throw new Error(`Invalid station indices for leg ${legIndex}. Expected ${legIndex} -> ${legIndex + 1}.`);
    }

    const legCoachIds = new Set(leg.detailsByCoach.map(d => d.coachId));

    // 2b. Check if the coaches in the schedule match the coaches on the train
    if (legCoachIds.size !== trainCoachIds.size || [...trainCoachIds].some(id => !legCoachIds.has(id))) {
        throw new Error(`Coach mismatch for leg ${legIndex}. The schedule must include details for all and only the train's coaches.`);
    }

    // 2c. Check details for each coach in the leg
    for (const detail of leg.detailsByCoach) {
        const trainCoach = train.coaches.find(c => c.coachId === detail.coachId);
        if (detail.totalSeats !== trainCoach.totalSeats) {
            throw new Error(`Total seats for coach ${detail.coachId} in leg ${legIndex} must match the train's configuration (${trainCoach.totalSeats}).`);
        }
        if (detail.seatsLeft > detail.totalSeats) {
            throw new Error(`Seats left for coach ${detail.coachId} in leg ${legIndex} cannot exceed total seats.`);
        }
        if (detail.price <= 0) {
            throw new Error(`Price for coach ${detail.coachId} in leg ${legIndex} must be a positive number.`);
        }
    }
  }

  return true;
};


const validateScheduleCreation = [
  body('trainId').isMongoId().withMessage('A valid Train ID is required.'),

  body('date')
    .isISO8601().withMessage('Date must be in a valid ISO 8601 format (e.g., YYYY-MM-DD).')
    .custom(isFutureDate)
    .toDate(),

  body('status').optional().equals('active').withMessage('Schedule status must be set to "active" upon creation.'),
  
  body('legs')
    .isArray({ min: 1 }).withMessage('At least one journey leg is required.')
    .custom(validateLegsAndCoaches), // The main consistency check
];

const validateScheduleUpdate = [
  param('scheduleId').isMongoId().withMessage('A valid scheduleId is required.'),
  
  // MODIFIED: Added the .custom(isFutureDate) validator here.
  body('date')
    .optional() // The field is optional...
    .isISO8601().withMessage('Date must be in a valid ISO 8601 format (e.g., YYYY-MM-DD).')
    .custom(isFutureDate) // ...but if it's provided, it MUST be a future date.
    .toDate(),
  
  body('status').optional().isIn(['active', 'cancelled']).withMessage('Status can only be updated to "active" or "cancelled".'),
];

module.exports = {
  validateMongoIdInParams,
  validateTrainIdInParams,
  validateScheduleCreation,
  validateScheduleUpdate
};