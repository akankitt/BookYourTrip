const mongoose = require('mongoose');
const { Schema } = mongoose;

const PricingBreakdownSchema = new Schema({
    basePrice: { type: Number, min: 0, default: 0 },
    urgencySurcharge: { type: Number, default: 0 },
    demandSurcharge: { type: Number, default: 0 },
    dayOfWeekSurcharge: { type: Number, default: 0 }
}, { _id: false });

const BookingSchema = new Schema({
    userId: { type: Schema.Types.ObjectId, required: true, index: true },
    trainId: { type: Schema.Types.ObjectId, required: true },
    scheduleId: { type: Schema.Types.ObjectId, required: true, index: true },
    fromStationCode: { type: String, required: true },
    toStationCode: { type: String, required: true },
    fromIndex: { type: Number, required: true },
    toIndex: { type: Number, required: true },
    coachId: { type: String, required: true },
    numberOfSeats: { type: Number, required: true, default: 1, min: 1 },
    basePricePerSeat: { type: Number, min: 0 },
    unitPrice: { type: Number, min: 0 },
    finalPrice: { type: Number, required: true, min: 0 },
    pricingBreakdown: { type: PricingBreakdownSchema },
    status: { type: String, enum: ['PENDING', 'RESERVED', 'CONFIRMED', 'FAILED', 'EXPIRED', 'CANCELLED' , 'FAILED_SEAT_RELEASED' , 'CANCELLED_SEAT_RELEASED'], default: 'PENDING' },
    journeyStartTime: { type: Date},
    journeyEndTime: { type: Date }, // <-- ADD THIS NEW FIELD
    reservationExpiresAt: { type: Date },
    paymentIntentId: { type: String },
    failureReason: { type: String },
    cancellationDate: { type: Date },
    cancellationPenalty: { type: Number, min: 0 },
    refundAmount: { type: Number, min: 0 },
}, { timestamps: true });

BookingSchema.index({ status: 1, reservationExpiresAt: 1 });
BookingSchema.index({ userId: 1, createdAt: -1 });

// Mongoose automatically looks for the plural, lowercase version of your model name: 'bookings'
module.exports = mongoose.model('Booking', BookingSchema);