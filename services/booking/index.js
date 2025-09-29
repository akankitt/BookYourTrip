require('dotenv').config({ path: __dirname + '/../../envs/booking.env' });
const express = require('express');
const mongoose = require('mongoose');
const { v4: uuidv4 } = require('uuid');

const app = express();
const Schema = mongoose.Schema;
app.use(express.json());

mongoose.connect(process.env.MONGO_URI)
  .then(() => console.log('booking mongo connected'))
  .catch(err => console.error('Booking service connection error:', err));

// --- Mongoose Models ---

// Define the models to perform lookups and validation
const Train = mongoose.model('Train', new Schema({
    providerId: { type: Schema.Types.ObjectId, ref: 'Provider' },
    name: String,
    number: String,
    coaches: [{
      coachId: String,
      type: String,
      totalSeats: Number
    }]
  }, { strict: false }), 'trains'); // Strict: false to handle schemaless data

const Schedule = mongoose.model('Schedule', new Schema({
    trainId: { type: Schema.Types.ObjectId, ref: 'Train' },
    date: Date,
    segments: [{
      fromIndex: Number,
      toIndex: Number,
      durationMinutes: Number,
      seatsByCoach: [{
        coachId: String,
        seatsLeft: Number,
        totalSeats: Number
      }]
    }],
    basePrices: [{
      coachId: String,
      classType: String,
      price: Number
    }]
  }, { strict: false }), 'schedules');

const ReservationSchema = new mongoose.Schema({
  scheduleId: { type: Schema.Types.ObjectId, ref: 'Schedule', required: true },
  userId: { type: Schema.Types.ObjectId, required: true },
  fromIndex: { type: Number, required: true },
  toIndex: { type: Number, required: true },
  coachId: { type: String, required: true },
  seatsBooked: { type: Number, required: true },
  totalAmount: { type: Number, required: true },
  status: { type: String, default: 'held', enum: ['held', 'confirmed', 'cancelled'] },
  expiresAt: { type: Date, expires: 0, default: Date.now }
});
const Reservation = mongoose.model('Reservation', ReservationSchema);

const BookingSchema = new mongoose.Schema({
  bookingRef: { type: String, unique: true, required: true },
  reservationId: { type: Schema.Types.ObjectId, ref: 'Reservation' },
  scheduleId: { type: Schema.Types.ObjectId, ref: 'Schedule', required: true },
  trainId: { type: Schema.Types.ObjectId, ref: 'Train', required: true },
  userId: { type: Schema.Types.ObjectId, required: true },
  providerId: { type: Schema.Types.ObjectId, ref: 'Provider' },
  fromIndex: { type: Number, required: true },
  toIndex: { type: Number, required: true },
  coachId: { type: String, required: true },
  seatsBooked: { type: Number, required: true },
  amountPaid: { type: Number, required: true },
  paymentStatus: { type: String, enum: ['paid', 'refunded', 'pending'], required: true },
  status: { type: String, enum: ['active', 'cancelled', 'completed'], default: 'active' },
  cancelledAt: Date,
  refundAmount: Number,
  meta: { seatAllocationNote: String },
  createdAt: { type: Date, default: Date.now }
});
const Booking = mongoose.model('Booking', BookingSchema);

// --- API Endpoints ---

// POST /booking/reserve
// Logic: Validate inputs, find schedule, check seats, create a reservation.
app.post('/booking/reserve', async (req, res) => {
  try {
    const { scheduleId, userId, fromIndex, toIndex, coachId, seatsBooked } = req.body;

    // Input Validation
    if (!scheduleId || !userId || fromIndex === undefined || toIndex === undefined || !coachId || !seatsBooked) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    // 1. Find the schedule and populate necessary train data
    const schedule = await Schedule.findById(scheduleId).populate('trainId');
    if (!schedule || !schedule.trainId) {
      return res.status(404).json({ error: 'Schedule or associated train not found' });
    }
    
    // 2. Validate fromIndex and toIndex
    const fromStop = schedule.trainId.stops.find(s => s.index === fromIndex);
    const toStop = schedule.trainId.stops.find(s => s.index === toIndex);
    if (!fromStop || !toStop || fromIndex >= toIndex) {
      return res.status(400).json({ error: 'Invalid origin or destination indices' });
    }

    // 3. Find the relevant segment in the schedule and check seat availability
    const segment = schedule.segments.find(seg => seg.fromIndex === fromIndex && seg.toIndex === toIndex);
    if (!segment) {
      return res.status(400).json({ error: 'Invalid segment for this schedule' });
    }

    // 4. Find the specific coach and check for available seats
    const coachSeats = segment.seatsByCoach.find(c => c.coachId === coachId);
    if (!coachSeats || coachSeats.seatsLeft < seatsBooked) {
      return res.status(400).json({ error: 'Not enough seats available' });
    }

    // 5. Calculate total amount
    const trainCoach = schedule.trainId.coaches.find(c => c.coachId === coachId);
    const basePrice = schedule.basePrices.find(p => p.classType === trainCoach.type);
    if (!basePrice) {
      return res.status(400).json({ error: 'Base price not found for this coach type' });
    }
    const totalAmount = basePrice.price * seatsBooked;

    // 6. Create a new reservation with a short TTL
    const newReservation = await Reservation.create({
      scheduleId,
      userId,
      fromIndex,
      toIndex,
      coachId,
      seatsBooked,
      totalAmount,
      expiresAt: new Date(Date.now() + 300000) // 5-minute hold
    });

    res.status(201).json({
      reservationId: newReservation._id,
      expiresAt: newReservation.expiresAt,
      totalAmount
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to create reservation', details: err.message });
  }
});

// POST /booking/confirm
// Logic: Verify reservation, create a final booking, and update seat availability.
app.post('/booking/confirm', async (req, res) => {
  try {
    const { reservationId } = req.body;

    // 1. Find the reservation and check its status
    const reservation = await Reservation.findById(reservationId);
    if (!reservation) {
      return res.status(404).json({ error: 'Reservation not found' });
    }
    if (reservation.status !== 'held') {
      return res.status(400).json({ error: 'Invalid or expired reservation' });
    }

    // 2. Find the schedule to get the train details and seats to update
    const schedule = await Schedule.findById(reservation.scheduleId).populate('trainId');
    if (!schedule || !schedule.trainId) {
      return res.status(404).json({ error: 'Schedule or associated train not found' });
    }

    // 3. Update seat availability in the schedule document
    const segment = schedule.segments.find(seg => seg.fromIndex === reservation.fromIndex && seg.toIndex === reservation.toIndex);
    const coachSeats = segment.seatsByCoach.find(c => c.coachId === reservation.coachId);
    
    if (coachSeats.seatsLeft < reservation.seatsBooked) {
      return res.status(400).json({ error: 'Race condition: not enough seats available' });
    }

    coachSeats.seatsLeft -= reservation.seatsBooked;
    await schedule.save();

    // 4. Create a final booking entry
    const newBooking = await Booking.create({
      bookingRef: uuidv4(),
      reservationId: reservation._id,
      scheduleId: schedule._id,
      trainId: schedule.trainId._id,
      userId: reservation.userId,
      providerId: schedule.trainId.providerId,
      fromIndex: reservation.fromIndex,
      toIndex: reservation.toIndex,
      coachId: reservation.coachId,
      seatsBooked: reservation.seatsBooked,
      amountPaid: reservation.totalAmount,
      paymentStatus: 'paid',
      status: 'active'
    });

    // 5. Update the reservation to 'confirmed'
    reservation.status = 'confirmed';
    await reservation.save();

    res.status(201).json({
      bookingId: newBooking._id,
      bookingRef: newBooking.bookingRef,
      message: 'Booking confirmed successfully'
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to confirm booking', details: err.message });
  }
});

// POST /booking/cancel
// Logic: Cancel an active booking and update its status.
app.post('/booking/cancel', async (req, res) => {
  try {
    const { bookingId } = req.body;
    const booking = await Booking.findById(bookingId);

    if (!booking) {
      return res.status(404).json({ error: 'Booking not found' });
    }
    if (booking.status !== 'active') {
      return res.status(400).json({ error: 'Booking is not active and cannot be cancelled' });
    }

    // Update booking status
    booking.status = 'cancelled';
    booking.cancelledAt = new Date();
    booking.paymentStatus = 'refunded';
    booking.refundAmount = booking.amountPaid; // Simplified refund logic
    await booking.save();

    // Revert seats back to schedule (important for seat management)
    const schedule = await Schedule.findById(booking.scheduleId).populate('trainId');
    const segment = schedule.segments.find(seg => seg.fromIndex === booking.fromIndex && seg.toIndex === booking.toIndex);
    const coachSeats = segment.seatsByCoach.find(c => c.coachId === booking.coachId);
    coachSeats.seatsLeft += booking.seatsBooked;
    await schedule.save();

    res.status(200).json({
      ok: true,
      message: 'Booking cancelled successfully',
      refundedAmount: booking.refundAmount
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to cancel booking', details: err.message });
  }
});

app.listen(process.env.PORT || 5006, () => console.log('booking up', process.env.PORT || 5006));