const express = require('express');
const router = express.Router();
const { createBooking, getBookingStatus, initiatePayment , cancelBooking, getUserBookings } = require('../controllers/bookingController.js');

router.post('/', createBooking);
router.get('/:bookingId/status', getBookingStatus);
router.post('/:bookingId/initiate-payment', initiatePayment);
router.get('/user-bookings', getUserBookings);
router.post('/:bookingId/cancel', cancelBooking); // New cancellation endpoint

module.exports = router;

