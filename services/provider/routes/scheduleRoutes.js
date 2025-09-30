const express = require('express');
const router = express.Router();

const { createSchedule } = require('../controllers/scheduleController.js');
const { verifyProvider } = require('../middlewares/authMiddleware.js');
const { handleValidationErrors } = require('../middlewares/validationMiddleware.js');
const { validateScheduleCreation } = require('../validators/scheduleValidators.js');

router.post(
    '/',
    verifyProvider,
    validateScheduleCreation,
    handleValidationErrors,
    createSchedule
);

module.exports = router;