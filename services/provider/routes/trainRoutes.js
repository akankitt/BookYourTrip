const express = require('express');
const router = express.Router();
const { createTrain, getMyTrains, getTrainById, updateTrain, deleteTrain } = require('../controllers/trainController.js');
const { handleValidationErrors } = require('../middlewares/validationMiddleware.js');
const { validateTrainCreation, validateTrainUpdate, validateMongoIdInParams } = require('../validators/trainValidators.js');

// No more router.use(verifyProvider)!

router.route('/trains') // Changed path to be explicit
    .post(validateTrainCreation, handleValidationErrors, createTrain)
    .get(getMyTrains);

router.route('/trains/:id')
    .get(validateMongoIdInParams, handleValidationErrors, getTrainById)
    .put(validateTrainUpdate, handleValidationErrors, updateTrain)
    .delete(validateMongoIdInParams, handleValidationErrors, deleteTrain);

module.exports = router;