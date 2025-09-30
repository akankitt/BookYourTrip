const express = require('express');
const router = express.Router();

const { signup, login, refresh, logout, getMe } = require('../controllers/authController.js');
const { signupValidator, loginValidator } = require('../validators/authValidators.js');
const { handleValidationErrors } = require('../middlewares/validationMiddleware.js');
const { protect } = require('../middlewares/authMiddleware.js');

router.post('/signup', signupValidator, handleValidationErrors, signup);
router.post('/login', loginValidator, handleValidationErrors, login);
router.post('/refresh', refresh);
router.post('/logout', logout);
router.get('/me', protect, getMe);

module.exports = router;