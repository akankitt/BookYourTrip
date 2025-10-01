const express = require('express');
const router = express.Router();

const { createSchedule,getSchedulesForTrain, updateSchedule, deleteSchedule } = require('../controllers/scheduleController.js');
const { verifyProvider } = require('../middlewares/authMiddleware.js');
const { handleValidationErrors } = require('../middlewares/validationMiddleware.js');
const { validateScheduleCreation, validateScheduleUpdate, validateMongoIdInParams, validateTrainIdInParams } = require('../validators/scheduleValidators.js');


router.post(
    '/',
    verifyProvider,
    validateScheduleCreation,
    handleValidationErrors,
    createSchedule
);

router.get(
    '/train/:trainId',
     validateTrainIdInParams,
      handleValidationErrors,
      getSchedulesForTrain
);

router.route('/:scheduleId')
    .put(validateScheduleUpdate, handleValidationErrors, updateSchedule)
    .delete(validateMongoIdInParams, handleValidationErrors, deleteSchedule);

module.exports = router;