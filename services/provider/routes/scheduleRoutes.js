const express = require('express');
const router = express.Router();
const { createSchedule, getSchedulesForTrain, getAllProviderSchedules, updateSchedule, deleteSchedule } = require('../controllers/scheduleController.js');
const { validateScheduleCreation, validateScheduleUpdate, validateMongoIdInParams, validateTrainIdInParams } = require('../validators/scheduleValidators.js');
const { handleValidationErrors } = require('../middlewares/validationMiddleware.js');

// No more verifyProvider middleware needed here.

router.post('/', validateScheduleCreation, handleValidationErrors, createSchedule);
router.get('/', getAllProviderSchedules); // New route to get all provider schedules
router.get('/train/:trainId', validateTrainIdInParams, handleValidationErrors, getSchedulesForTrain);
router.route('/:scheduleId')
    .put(validateScheduleUpdate, handleValidationErrors, updateSchedule)
    .delete(validateMongoIdInParams, handleValidationErrors, deleteSchedule);

module.exports = router;