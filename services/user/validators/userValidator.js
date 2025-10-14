const { body } = require('express-validator');

exports.updateProfileValidator = [
  body('name')
    .optional()
    .trim()
    .notEmpty().withMessage('Name cannot be empty.')
    .isLength({ min: 2 }).withMessage('Name must be at least 2 characters long.'),
];

exports.changeEmailValidator = [
  body('newEmail')
    .isEmail().withMessage('Please provide a valid new email address.')
    .normalizeEmail(),
  body('currentPassword')
    .notEmpty().withMessage('Your current password is required to change your email.'),
];

exports.changePasswordValidator = [
  body('currentPassword')
    .notEmpty().withMessage('Your current password is required.'),
  body('newPassword')
    .isLength({ min: 8 }).withMessage('New password must be at least 8 characters long.')
    .matches(/\d/).withMessage('New password must contain a number.')
    .matches(/[a-zA-Z]/).withMessage('New password must contain a letter.'),
];