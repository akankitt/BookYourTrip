const express = require('express');
const router = express.Router();
const { createBooking, getBookingStatus } = require('../controllers/bookingController.js');

router.post('/', createBooking);
router.get('/:bookingId/status', getBookingStatus);

module.exports = router;