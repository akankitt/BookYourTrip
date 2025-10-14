// validators/trainValidators.js

const { body, param } = require('express-validator');

// For routes with an /:id parameter
const validateMongoIdInParams = [
  param('id').isMongoId().withMessage('Invalid ID format in URL parameter.')
];

// --- NEW: Standalone validation function for stops array ---
const validateStopsArray = (stops, { req }) => {
  // Check consistency with root start/end station codes
  if (stops[0].code !== req.body.startStationCode) {
    throw new Error('The startStationCode must match the code of the first stop.');
  }
  if (stops[stops.length - 1].code !== req.body.endStationCode) {
    throw new Error('The endStationCode must match the code of the last stop.');
  }

  const timeRegex = /^([01]\d|2[0-3]):[0-5]\d$/;

  for (let i = 0; i < stops.length; i++) {
    const stop = stops[i];
    if (stop.index !== i) {
      throw new Error(`Stop indices must be sequential. Found index ${stop.index} at position ${i}.`);
    }
    
    if (stop.arrivalTime && !timeRegex.test(stop.arrivalTime)) {
      throw new Error(`Invalid arrivalTime format for stop '${stop.code}'. Must be in HH:mm 24-hour format.`);
    }
    if (stop.departureTime && !timeRegex.test(stop.departureTime)) {
      throw new Error(`Invalid departureTime format for stop '${stop.code}'. Must be in HH:mm 24-hour format.`);
    }

    const isStartStation = (i === 0);
    const isEndStation = (i === stops.length - 1);

    if (isStartStation) {
      if (!stop.departureTime) { 
        throw new Error('The first stop (origin) must have a valid departureTime.');
      }
    } else if (isEndStation) {
      if (!stop.arrivalTime) {
        throw new Error('The last stop (destination) must have a valid arrivalTime.');
      }
    } else {
      if (!stop.arrivalTime) {
        throw new Error(`Intermediate stop '${stop.code}' (index ${i}) must have a valid arrivalTime.`);
      }
      if (!stop.departureTime) {
        throw new Error(`Intermediate stop '${stop.code}' (index ${i}) must have a valid departureTime.`);
      }
      if (stop.departureTime <= stop.arrivalTime) {
        throw new Error(`At stop ${stop.code} (index ${i}), departure time (${stop.departureTime}) must be after arrival time (${stop.arrivalTime}).`);
      }
    }
  }
  return true; // Indicates validation passed
};

// --- NEW: Standalone validation function for coaches array ---
const validateCoachesArray = (coaches) => {
  const coachIds = coaches.map(c => c.coachId);
  const uniqueCoachIds = new Set(coachIds);
  if (uniqueCoachIds.size !== coachIds.length) {
    throw new Error('Coach IDs must be unique within a train.');
  }
  return true;
};


// For POST /trains
const validateTrainCreation = [
  body('name').isString().trim().notEmpty().withMessage('Name is required and must be a string.'),
  body('number')
    .isString().trim()
    .isLength({ min: 5, max: 5 }).withMessage('Train number must be exactly 5 digits.')
    .isNumeric().withMessage('Train number must contain only digits.'),
  body('startStationCode').notEmpty().withMessage('Start station code is required.'),
  body('endStationCode').notEmpty().withMessage('End station code is required.'),
  
  // Now we use the standalone function
  body('stops').isArray({ min: 2 }).withMessage('There must be at least 2 stops.').custom(validateStopsArray),
  body('stops.*.index').isNumeric().withMessage('Stop index must be a number.'),
  body('stops.*.code').notEmpty().withMessage('Stop station code is required.'),
  body('stops.*.dayOffset').isNumeric().withMessage('Stop day offset must be a number.'),
  
  // Now we use the standalone function
  body('coaches').isArray({ min: 1 }).withMessage('At least one coach is required.').custom(validateCoachesArray),
  body('coaches.*.coachId').notEmpty().withMessage('Coach ID is required.'),
  body('coaches.*.type').notEmpty().withMessage('Coach type is required.'),
  body('coaches.*.totalSeats').isNumeric().withMessage('Total seats must be a number.'),
  
  body('attributes.AC').optional().isBoolean().withMessage('AC attribute must be a boolean.'),
  body('attributes.sleeper').optional().isBoolean().withMessage('Sleeper attribute must be a boolean.')
];

// For PUT /trains/:id
const validateTrainUpdate = [
  ...validateMongoIdInParams,
  body('name').optional().isString().trim().notEmpty().withMessage('Name cannot be empty.'),
  body('number').optional().isString().trim()
    .isLength({ min: 5, max: 5 }).withMessage('Train number must be exactly 5 digits.')
    .isNumeric().withMessage('Train number must contain only digits.'),
  body('startStationCode').optional().notEmpty(),
  body('endStationCode').optional().notEmpty(),

  // MODIFIED: This is the corrected, robust way to apply the optional validation.
  // We simply call the standalone function here as well.
  body('stops')
    .optional()
    .isArray({ min: 2 }).withMessage('If provided, stops must have at least 2 entries.')
    .custom(validateStopsArray),

  // MODIFIED: Applying the same corrected pattern to coaches.
  body('coaches')
    .optional()
    .isArray({ min: 1 }).withMessage('If provided, at least one coach is required.')
    .custom(validateCoachesArray),

  body('attributes.AC').optional().isBoolean(),
  body('attributes.sleeper').optional().isBoolean()
];

module.exports = {
  validateMongoIdInParams,
  validateTrainCreation,
  validateTrainUpdate
};