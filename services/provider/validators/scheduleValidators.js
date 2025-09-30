// validators/scheduleValidators.js
const { body } = require('express-validator');

const validateScheduleCreation = [
  body('trainId')
    .isMongoId().withMessage('A valid Train ID is required.'),

  body('date')
    .isISO8601().withMessage('Date must be in a valid ISO 8601 format (YYYY-MM-DD).')
    .toDate(), // Sanitizer to convert the string to a Date object

  body('status')
    .equals('active').withMessage('Schedule status must be set to "active" upon creation.'),
    
  body('segments')
    .isArray({ min: 1 }).withMessage('At least one segment is required.'),
  body('segments.*.fromIndex').isNumeric().withMessage('Segment fromIndex is required and must be a number.'),
  body('segments.*.toIndex').isNumeric().withMessage('Segment toIndex is required and must be a number.'),

  body('basePrices')
    .isArray({ min: 1 }).withMessage('At least one base price is required.'),
  body('basePrices.*.classType').notEmpty().withMessage('Price classType is required.'),
  body('basePrices.*.price').isNumeric().withMessage('Price must be a number.'),
];

module.exports = {
  validateScheduleCreation
};