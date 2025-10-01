const { body, param } = require('express-validator');

const validateMongoIdInParams = [
  param('scheduleId').isMongoId().withMessage('A valid scheduleId is required in the URL.'),
];

const validateTrainIdInParams = [
  param('trainId').isMongoId().withMessage('A valid trainId is required in the URL.'),
];

// This is a regular expression that matches the YYYY-MM-DD format.
const iso8601Regex = /^\d{4}-\d{2}-\d{2}(T\d{2}:\d{2}:\d{2}(\.\d{3})?Z)?$/;

const validateScheduleCreation = [
  body('trainId')
    .isMongoId().withMessage('A valid Train ID is required.'),

  // --- THIS IS THE FIX FOR OLDER VERSIONS ---
  body('date')
    .matches(iso8601Regex).withMessage('Date must be in a valid ISO 8601 format (e.g., YYYY-MM-DD).')
    .toDate(), // .toDate() usually works in older versions as well

  body('status')
    .equals('active').withMessage('Schedule status must be set to "active" upon creation.'),
    
  // The rest of the validation rules are compatible with older versions
  body('legs')
    .isArray({ min: 1 }).withMessage('At least one journey leg is required.'),
  body('legs.*.startStationIndex').isNumeric().withMessage('Leg startStationIndex is required.'),
  body('legs.*.endStationIndex').isNumeric().withMessage('Leg endStationIndex is required.'),
  body('legs.*.detailsByCoach').isArray({ min: 1 }).withMessage('Leg must have details for at least one coach.'),
  body('legs.*.detailsByCoach.*.coachId').notEmpty().withMessage('Coach ID in details is required.'),
  body('legs.*.detailsByCoach.*.seatsLeft').isNumeric().withMessage('Seats left must be a number.'),
  body('legs.*.detailsByCoach.*.totalSeats').isNumeric().withMessage('Total seats must be a number.'),
  body('legs.*.detailsByCoach.*.price').isNumeric().withMessage('Price must be a number and is required for each coach.'),
];

const validateScheduleUpdate = [
  param('scheduleId').isMongoId().withMessage('A valid scheduleId is required.'),
  body('date').optional().isISO8601().toDate(),
  body('status').optional().isIn(['active', 'cancelled']),
  body('legs').optional().isArray({ min: 1 }),
  // Add more specific optional validations as needed
];


module.exports = {
  validateMongoIdInParams,
  validateTrainIdInParams,
  validateScheduleCreation,
  validateScheduleUpdate
};