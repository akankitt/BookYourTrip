const express = require('express');
const router = express.Router();

// Corrected imports to ensure all variables are defined functions
const {
  createTrain,
  getMyTrains,
  getTrainById,
  updateTrain,
  deleteTrain
} = require('../controllers/trainController.js');

const { verifyProvider } = require('../middlewares/authMiddleware.js');
const { handleValidationErrors } = require('../middlewares/validationMiddleware.js');

const {
  validateTrainCreation,
  validateTrainUpdate,
  validateMongoIdInParams
} = require('../validators/trainValidators.js');


router.use(verifyProvider);

router.route('/')
    .post(validateTrainCreation, handleValidationErrors, createTrain)
    .get(getMyTrains);

router.route('/:id')
    .get(validateMongoIdInParams, handleValidationErrors, getTrainById)
    .put(validateTrainUpdate, handleValidationErrors, updateTrain)
    .delete(validateMongoIdInParams, handleValidationErrors, deleteTrain);

module.exports = router;