const express = require('express');
const router = express.Router();

// --- Import Controllers and Middlewares ---
const { signup, login, refresh, logout, getMe } = require('../controllers/authController.js');
const { signupValidator, loginValidator } = require('../validators/authValidators.js');
const { handleValidationErrors } = require('../middlewares/validationMiddleware.js');
const { protect } = require('../middlewares/authMiddleware.js');

// All these routes will automatically be protected by the 'verifyInternalRequest'
// middleware because of how we set it up in index.js.

// --- Public-facing (but internally secured) Routes ---
router.post('/signup', signupValidator, handleValidationErrors, signup);
router.post('/login', loginValidator, handleValidationErrors, login);
router.post('/refresh', refresh);
router.post('/logout', logout);

// --- Protected Route ---
// This route has an *additional* layer of security ('protect') to ensure a
// user is actually logged in (i.e., the x-user-info header exists).
router.get('/me', protect, getMe);

module.exports = router;