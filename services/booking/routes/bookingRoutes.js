const express = require('express');
const router = express.Router();
const { createBooking, getBookingStatus, initiatePayment } = require('../controllers/bookingController.js');

router.post('/', createBooking);
router.get('/:bookingId/status', getBookingStatus);
router.post('/:bookingId/initiate-payment', initiatePayment);

module.exports = router;
