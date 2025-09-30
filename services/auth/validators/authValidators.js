const { body } = require('express-validator');

const signupValidator = [
  body('email').isEmail().withMessage('Please enter a valid email address.'),
  body('password')
    .isLength({ min: 8 }).withMessage('Password must be at least 8 characters long.')
    .matches(/\d/).withMessage('Password must contain at least one number.')
    .matches(/[a-zA-Z]/).withMessage('Password must contain at least one letter.'),
  body('name').trim().notEmpty().withMessage('Name is required.'),
  body('role').isIn(['buyer', 'provider']).withMessage('Invalid role specified. Must be "buyer" or "provider".')
];

const loginValidator = [
  body('email').isEmail().withMessage('Please enter a valid email address.'),
  body('password').notEmpty().withMessage('Password cannot be empty.')
];

module.exports = { signupValidator, loginValidator };