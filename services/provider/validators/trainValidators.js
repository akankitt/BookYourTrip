const { body, param } = require('express-validator');

// For routes with an /:id parameter
const validateMongoIdInParams = [
  param('id').isMongoId().withMessage('Invalid ID format in URL parameter.')
];

// For POST /trains
const validateTrainCreation = [
  body('name').isString().trim().notEmpty().withMessage('Name is required and must be a string.'),
  body('number').isString().trim().notEmpty().withMessage('Train number is required.'),
  body('startStationCode').notEmpty().withMessage('Start station code is required.'),
  body('endStationCode').notEmpty().withMessage('End station code is required.'),
  body('stops').isArray({ min: 2 }).withMessage('There must be at least 2 stops (origin and destination).'),
  body('stops.*.index').isNumeric().withMessage('Stop index must be a number.'),
  body('stops.*.code').notEmpty().withMessage('Stop station code is required.'),
  body('stops.*.dayOffset').isNumeric().withMessage('Stop day offset must be a number.'),
  body('coaches').isArray({ min: 1 }).withMessage('At least one coach is required.'),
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
  body('number').optional().isString().trim().notEmpty().withMessage('Number cannot be empty.'),
  body('startStationCode').optional().notEmpty(),
  body('endStationCode').optional().notEmpty(),
  body('stops').optional().isArray({ min: 2 }).withMessage('If provided, stops must have at least 2 entries.'),
  body('stops.*.index').optional().isNumeric(),
  body('stops.*.code').optional().notEmpty(),
  body('coaches').optional().isArray({ min: 1 }).withMessage('If provided, at least one coach is required.'),
  body('coaches.*.coachId').optional().notEmpty(),
  body('coaches.*.type').optional().notEmpty(),
  body('coaches.*.totalSeats').optional().isNumeric(),
  body('attributes.AC').optional().isBoolean(),
  body('attributes.sleeper').optional().isBoolean()
];

module.exports = {
  validateMongoIdInParams,
  validateTrainCreation,
  validateTrainUpdate
};
