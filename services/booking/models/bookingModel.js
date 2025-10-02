const mongoose = require('mongoose');
const { Schema } = mongoose;

const BookingSchema = new Schema({
    userId: { type: Schema.Types.ObjectId, required: true, index: true },
    trainId: { type: Schema.Types.ObjectId, required: true },
    scheduleId: { type: Schema.Types.ObjectId, required: true, index: true },
    fromStationCode: { type: String, required: true },
    toStationCode: { type: String, required: true },
    fromIndex: { type: Number, required: true },
    toIndex: { type: Number, required: true },
    coachId: { type: String, required: true },
    numberOfSeats: { type: Number, required: true, default: 1 },
    finalPrice: { type: Number },
    status: { type: String, enum: ['PENDING', 'RESERVED', 'CONFIRMED', 'FAILED', 'EXPIRED', 'CANCELLED'], default: 'PENDING' },
    reservationExpiresAt: { type: Date },
    paymentIntentId: { type: String },
    failureReason: { type: String }
}, { timestamps: true });

// Mongoose automatically looks for the plural, lowercase version of your model name: 'bookings'
module.exports = mongoose.model('Booking', BookingSchema);