const express = require('express');
const router = express.Router();
const { createBooking, getBookingStatus, initiatePayment, getUserBookings, cancelBooking } = require('../controllers/bookingController.js');

router.get('/user-bookings', getUserBookings);
router.post('/', createBooking);
router.get('/:bookingId', getBookingStatus);
router.post('/:bookingId/initiate-payment', initiatePayment);
router.delete('/:bookingId', cancelBooking);

module.exports = router;


// import express from 'express';
// import {
//     createBooking,
//     getBookingStatus,
//     initiatePayment,
//     getUserBookings, // new
//     cancelBooking    // new
// } from '../controllers/bookingController.js';

// const router = express.Router();

// // GET all bookings for the authenticated user
// router.get('/user-bookings', getUserBookings);

// // POST to create a new booking
// router.post('/', createBooking);

// // GET status for a specific booking
// router.get('/:bookingId', getBookingStatus);

// // POST to initiate payment for a booking
// router.post('/:bookingId/initiate-payment', initiatePayment);

// // DELETE to cancel a booking
// router.delete('/:bookingId', cancelBooking);

// export default router;
