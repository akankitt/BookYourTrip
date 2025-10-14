const mongoose = require('mongoose');
const Booking = require('../models/bookingModel');
const Schedule = require('../models/scheduleModel');
const Train = require('../models/trainModel'); // --- THIS IS THE FIX ---
const { sendToQueue } = require('../services/queue');
const axios = require('axios');

const { ObjectId } = mongoose.Types;

exports.createBooking = async (req, res) => {
    const { trainId, scheduleId, fromIndex, toIndex, fromStationCode, toStationCode, coachId, numberOfSeats } = req.body;
    const userInfoHeader = req.headers['x-user-info'];

    if (!userInfoHeader) {
        return res.status(401).json({ error: 'Not authorized, no user info provided.' });
    }

    let userInfo;
    try {
        userInfo = JSON.parse(userInfoHeader);
    } catch (parseError) {
        return res.status(400).json({ error: 'Invalid user info format.' });
    }

    if (!userInfo?.userId || !ObjectId.isValid(userInfo.userId)) {
        return res.status(401).json({ error: 'Invalid user identity.' });
    }

    const missingFields = [];
    if (!trainId) missingFields.push('trainId');
    if (!scheduleId) missingFields.push('scheduleId');
    if (fromIndex === undefined) missingFields.push('fromIndex');
    if (toIndex === undefined) missingFields.push('toIndex');
    if (!fromStationCode) missingFields.push('fromStationCode');
    if (!toStationCode) missingFields.push('toStationCode');
    if (!coachId) missingFields.push('coachId');
    if (numberOfSeats === undefined) missingFields.push('numberOfSeats');
    if (missingFields.length > 0) {
        return res.status(400).json({ error: `Missing required fields: ${missingFields.join(', ')}` });
    }

    if (!ObjectId.isValid(trainId) || !ObjectId.isValid(scheduleId)) {
        return res.status(400).json({ error: 'Invalid trainId or scheduleId.' });
    }

    if (!Number.isInteger(fromIndex) || !Number.isInteger(toIndex) || fromIndex < 0 || toIndex <= fromIndex) {
        return res.status(400).json({ error: 'Invalid travel leg indices.' });
    }

    const sanitizedFromCode = String(fromStationCode).trim().toUpperCase();
    const sanitizedToCode = String(toStationCode).trim().toUpperCase();
    const sanitizedCoachId = String(coachId).trim();

    if (!sanitizedFromCode || !sanitizedToCode || !sanitizedCoachId) {
        return res.status(400).json({ error: 'Station codes and coachId must be non-empty strings.' });
    }

    const seatsRequested = Number(numberOfSeats);
    if (!Number.isInteger(seatsRequested) || seatsRequested <= 0) {
        return res.status(400).json({ error: 'numberOfSeats must be a positive integer.' });
    }

    const toCurrency = (value, fallback = 0) => {
        const numeric = Number(value);
        if (!Number.isFinite(numeric)) {
            const fallbackNumeric = Number(fallback);
            return Math.round((Number.isFinite(fallbackNumeric) ? fallbackNumeric : 0) * 100) / 100;
        }
        return Math.round(numeric * 100) / 100;
    };

    if (!process.env.BOOKING_QUEUE_NAME) {
        console.error('BOOKING_QUEUE_NAME env variable is not set.');
        return res.status(500).json({ error: 'Booking queue not configured.' });
    }

    if (!process.env.PRICING_SERVICE_URL) {
        console.error('PRICING_SERVICE_URL env variable is not set.');
        return res.status(500).json({ error: 'Pricing service unavailable.' });
    }

    if (!process.env.INTERNAL_API_SECRET) {
        console.error('INTERNAL_API_SECRET env variable is not set.');
        return res.status(500).json({ error: 'Internal authentication not configured.' });
    }

    let schedule;
    try {
        schedule = await Schedule.findById(scheduleId).lean();
    } catch (error) {
        console.error(`Failed to fetch schedule ${scheduleId}:`, error);
        return res.status(500).json({ error: 'Unable to load schedule information.' });
    }

    if (!schedule) {
        return res.status(404).json({ error: 'Schedule not found.' });
    }

    if (!Array.isArray(schedule.legs) || schedule.legs.length === 0) {
        return res.status(400).json({ error: 'Schedule has no legs for pricing.' });
    }

    if (schedule.trainId && schedule.trainId.toString() !== String(trainId)) {
        return res.status(400).json({ error: 'Schedule does not belong to the selected train.' });
    }

    const relevantLegs = schedule.legs.filter((leg) =>
        Number.isInteger(leg.startStationIndex) &&
        Number.isInteger(leg.endStationIndex) &&
        leg.startStationIndex >= fromIndex &&
        leg.endStationIndex <= toIndex
    );

    if (relevantLegs.length !== (toIndex - fromIndex)) {
        return res.status(400).json({ error: 'Invalid journey indices provided.' });
    }

    let basePricePerSeat = 0;
    for (const leg of relevantLegs) {
        const coachDetail = Array.isArray(leg.detailsByCoach)
            ? leg.detailsByCoach.find((detail) => detail.coachId === sanitizedCoachId)
            : null;

        if (!coachDetail) {
            return res.status(404).json({ error: `Coach ${sanitizedCoachId} not found for the selected journey.` });
        }

        if (typeof coachDetail.price !== 'number' || coachDetail.price < 0) {
            return res.status(500).json({ error: 'Invalid pricing configuration for selected coach.' });
        }

        if (coachDetail.seatsLeft < seatsRequested) {
            return res.status(409).json({ error: 'Insufficient seats available for the requested coach.' });
        }

        basePricePerSeat += coachDetail.price;
    }

    if (!Number.isFinite(basePricePerSeat) || basePricePerSeat <= 0) {
        return res.status(500).json({ error: 'Unable to determine base price for journey.' });
    }

    // --- ADD THIS NEW LOGIC BEFORE CREATING THE BOOKING PAYLOAD ---
    let calculatedEndTime;
    let calculatedStartTime;
    try {
        const train = await Train.findById(trainId).lean();
        if (!train) throw new Error('Train not found for time calculation.');

        // Calculate journey END time (arrival at destination)
        const arrivalStop = train.stops.find(stop => stop.index === toIndex);
        if (!arrivalStop || !arrivalStop.arrivalTime) throw new Error('Arrival stop not found.');

        const arrivalDateTime = new Date(schedule.date);
        const [arrivalHours, arrivalMinutes] = arrivalStop.arrivalTime.split(':').map(Number);
        const arrivalDayOffset = arrivalStop.dayOffset || 0;

        arrivalDateTime.setUTCHours(arrivalHours, arrivalMinutes, 0, 0);
        arrivalDateTime.setUTCDate(arrivalDateTime.getUTCDate() + arrivalDayOffset);
        calculatedEndTime = arrivalDateTime;

        // Calculate journey START time (departure from source)
        const departureStop = train.stops.find(stop => stop.index === fromIndex);
        if (!departureStop || !departureStop.departureTime) throw new Error('Departure stop not found.');

        const departureDateTime = new Date(schedule.date);
        const [departureHours, departureMinutes] = departureStop.departureTime.split(':').map(Number);
        const departureDayOffset = departureStop.dayOffset || 0;

        departureDateTime.setUTCHours(departureHours, departureMinutes, 0, 0);
        departureDateTime.setUTCDate(departureDateTime.getUTCDate() + departureDayOffset);
        calculatedStartTime = departureDateTime;

    } catch (calcError) {
        console.error('Failed to calculate journey start/end times during booking creation:', calcError);
        // Allow the booking to proceed without calculated times if needed
    }
    // -----------------------------------------------------------------

    const roundedBasePricePerSeat = toCurrency(basePricePerSeat);

    let pricingData;
    try {
        const pricingResponse = await axios.post(
            `${process.env.PRICING_SERVICE_URL}/calculate-price`,
            { scheduleId, fromIndex, toIndex, coachId: sanitizedCoachId },
            { headers: { 'x-internal-secret': process.env.INTERNAL_API_SECRET } }
        );
        pricingData = pricingResponse?.data;
    } catch (error) {
        const meta = error.response?.data || error.message;
        console.error(`Failed to fetch dynamic price for booking request:`, meta);
        return res.status(502).json({ error: 'Pricing service unavailable. Please try again later.' });
    }

    const unitFinalPrice = Number(pricingData?.finalPrice);
    if (!Number.isFinite(unitFinalPrice) || unitFinalPrice <= 0) {
        console.error('Pricing service returned invalid final price:', pricingData);
        return res.status(502).json({ error: 'Pricing service returned an invalid response.' });
    }

    const roundedUnitPrice = toCurrency(unitFinalPrice);
    const totalBasePrice = toCurrency(roundedBasePricePerSeat * seatsRequested, roundedBasePricePerSeat * seatsRequested);
    const normalizedFinalPrice = toCurrency(roundedUnitPrice * seatsRequested, totalBasePrice);
    const normalizedBreakdown = (pricingData && typeof pricingData.breakdown === 'object') ? {
        basePrice: toCurrency(pricingData.breakdown.basePrice, roundedBasePricePerSeat),
        urgencySurcharge: toCurrency(pricingData.breakdown.urgencySurcharge),
        demandSurcharge: toCurrency(pricingData.breakdown.demandSurcharge),
        dayOfWeekSurcharge: toCurrency(pricingData.breakdown.dayOfWeekSurcharge)
    } : undefined;
    
    let booking;
    try {
        const bookingPayload = {
            userId: userInfo.userId,
            trainId,
            scheduleId,
            fromIndex,
            toIndex,
            fromStationCode: sanitizedFromCode,
            toStationCode: sanitizedToCode,
            coachId: sanitizedCoachId,
            numberOfSeats: seatsRequested,
            basePricePerSeat: Number(roundedBasePricePerSeat),
            unitPrice: Number(roundedUnitPrice),
            finalPrice: Number(normalizedFinalPrice),
            journeyStartTime: calculatedStartTime,
            journeyEndTime: calculatedEndTime,
            status: 'PENDING'
        };

        if (!Number.isFinite(bookingPayload.finalPrice) || bookingPayload.finalPrice <= 0) {
            throw new Error('COMPUTED_FINAL_PRICE_INVALID');
        }

        if (normalizedBreakdown) {
            bookingPayload.pricingBreakdown = normalizedBreakdown;
        }

        booking = await Booking.create(bookingPayload);
    } catch (error) {
        console.error('Booking initiation error:', error?.message || error);
        if (error?.errors) {
            console.error('Booking validation details:', Object.fromEntries(Object.entries(error.errors).map(([key, value]) => [key, value?.message])));
        }
        return res.status(500).json({ error: 'Failed to persist booking request.' });
    }

    try {
        sendToQueue(process.env.BOOKING_QUEUE_NAME, { bookingId: booking._id });
        console.log(`[API] Booking request ${booking._id} accepted and sent to queue.`);
    } catch (queueError) {
        console.error(`Failed to enqueue booking ${booking._id}:`, queueError);
        await Booking.findByIdAndUpdate(booking._id, {
            status: 'FAILED',
            failureReason: 'QUEUE_PUBLISH_FAILED'
        });
        return res.status(503).json({ error: 'Booking queue unavailable. Please try again later.' });
    }

    return res.status(202).json({
        message: 'Booking request received. A seat is being reserved for you.',
        bookingId: booking._id,
        finalPrice: normalizedFinalPrice,
        unitPrice: roundedUnitPrice,
        basePricePerSeat: roundedBasePricePerSeat,
        priceBreakdown: normalizedBreakdown
    });
};

exports.initiatePayment = async (req, res) => {
    const { bookingId } = req.params;
    const userInfoHeader = req.headers['x-user-info'];

    if (!userInfoHeader) {
        return res.status(401).json({ error: 'Not authorized, no user info provided.' });
    }

    let userInfo;
    try {
        userInfo = JSON.parse(userInfoHeader);
    } catch (parseError) {
        return res.status(400).json({ error: 'Invalid user info format.' });
    }

    if (!userInfo?.userId || !ObjectId.isValid(userInfo.userId)) {
        return res.status(401).json({ error: 'Invalid user identity.' });
    }

    if (!ObjectId.isValid(bookingId)) {
        return res.status(400).json({ error: 'Invalid bookingId.' });
    }

    if (!process.env.PAYMENT_SERVICE_URL || !process.env.INTERNAL_API_SECRET) {
        console.error('Payment service or internal secret is not configured.');
        return res.status(500).json({ error: 'Payment processing is currently unavailable.' });
    }

    try {
        // Find the booking and ensure it's in the correct state to be paid for.
        const booking = await Booking.findOne({
            _id: bookingId,
            userId: userInfo.userId,
        }).lean();

        if (!booking) {
            return res.status(404).json({ error: 'Booking not found or you do not have permission to view it.' });
        }

        if (booking.status !== 'RESERVED') {
            return res.status(409).json({ error: `Booking cannot be paid for in its current state: ${booking.status}` });
        }

        // If a payment intent already exists, return its details instead of creating a new one.
        if (booking.paymentIntentId) {
            try {
                // Re-fetch the payment intent from the payment service to get a fresh client secret
                const paymentResponse = await axios.get(
                    `${process.env.PAYMENT_SERVICE_URL}/payment-intent/${booking.paymentIntentId}`,
                    { headers: { 'x-internal-secret': process.env.INTERNAL_API_SECRET } }
                );

                const paymentData = paymentResponse?.data;

                if (!paymentData?.clientSecret) {
                    console.error(`[API] Payment service did not return a client secret for existing PI ${booking.paymentIntentId}.`);
                    // Fallback to creating a new one by clearing the old ID
                    await Booking.updateOne({ _id: bookingId }, { $unset: { paymentIntentId: "" } });
                    // This will cause the logic to proceed to the 'create' block below on a retry
                    return res.status(502).json({ error: 'Could not retrieve existing payment details. Please try again.' });
                }

                return res.status(200).json({
                    message: 'Payment intent already exists.',
                    bookingId: booking._id,
                    paymentIntentId: booking.paymentIntentId,
                    paymentClientSecret: paymentData.clientSecret, // Return the re-fetched secret
                });

            } catch (error) {
                const meta = error.response?.data || error.message;
                console.error(`[API] Failed to re-fetch payment intent ${booking.paymentIntentId}:`, meta);
                // As a fallback, unset the PI so a new one can be created on the next attempt
                await Booking.updateOne({ _id: bookingId }, { $unset: { paymentIntentId: "" } });
                return res.status(502).json({ error: 'Failed to retrieve payment details. Please try again.' });
            }
        }

        if (typeof booking.finalPrice !== 'number' || booking.finalPrice <= 0) {
            return res.status(409).json({ error: 'Booking price not finalized. Cannot initiate payment.' });
        }

        // Create payment intent via the payment service
        const paymentResponse = await axios.post(
            `${process.env.PAYMENT_SERVICE_URL}/create-intent`,
            { bookingId: booking._id, amount: booking.finalPrice },
            { headers: { 'x-internal-secret': process.env.INTERNAL_API_SECRET } }
        );

        const paymentData = paymentResponse?.data;
        if (!paymentData?.paymentIntentId || !paymentData?.clientSecret) {
            console.error(`[API] Payment service returned incomplete data for ${bookingId}.`, paymentData);
            return res.status(502).json({ error: 'Payment service returned an unexpected response.' });
        }

        // Atomically update the booking with the new paymentIntentId
        const updatedBooking = await Booking.findOneAndUpdate(
            { _id: bookingId, status: 'RESERVED', paymentIntentId: { $exists: false } },
            { $set: { paymentIntentId: paymentData.paymentIntentId } },
            { new: true }
        ).lean();

        if (!updatedBooking) {
            // This can happen if another request created an intent in the meantime (race condition).
            // In this case, we tell the user to try fetching the status again.
            return res.status(409).json({ error: 'Booking was updated by another request. Please try again.' });
        }

        return res.status(200).json({
            message: 'Payment intent created successfully.',
            bookingId: updatedBooking._id,
            paymentIntentId: updatedBooking.paymentIntentId,
            paymentClientSecret: paymentData.clientSecret
        });

    } catch (error) {
        const meta = error.response?.data || error.message;
        console.error(`[API] Failed to create payment intent for ${bookingId}:`, meta);
        return res.status(502).json({ error: 'Failed to initiate payment.' });
    }
};

exports.getBookingStatus = async (req, res) => {
    const { bookingId } = req.params;
    const userInfoHeader = req.headers['x-user-info'];

    if (!userInfoHeader) {
        return res.status(401).json({ error: 'Not authorized, no user info provided.' });
    }

    let userInfo;
    try {
        userInfo = JSON.parse(userInfoHeader);
    } catch (parseError) {
        return res.status(400).json({ error: 'Invalid user info format.' });
    }

    if (!userInfo?.userId || !ObjectId.isValid(userInfo.userId)) {
        return res.status(401).json({ error: 'Invalid user identity.' });
    }

    if (!ObjectId.isValid(bookingId)) {
        return res.status(400).json({ error: 'Invalid bookingId.' });
    }

    try {
        const booking = await Booking.findById(bookingId).lean();
        if (!booking) return res.status(404).json({ error: 'Booking not found.' });
        
        if (booking.userId?.toString() !== userInfo.userId) {
            return res.status(403).json({ error: 'Forbidden: You can only view your own bookings.' });
        }
        
        // The GET endpoint is now purely for reading status. 
        // The client will receive the booking state, and if it's 'RESERVED',
        // it can then call the new POST /:bookingId/initiate-payment endpoint.
        res.status(200).json(booking);
    } catch (error) {
        console.error("Get booking status error:", error);
        res.status(500).json({ error: 'Failed to fetch booking status.' });
    }
};


// ...existing code...

exports.cancelBooking = async (req, res) => {
    const { bookingId } = req.params;
    const userInfoHeader = req.headers['x-user-info'];

    if (!userInfoHeader) {
        return res.status(401).json({ error: 'Not authorized, no user info provided.' });
    }

    let userInfo;
    try {
        userInfo = JSON.parse(userInfoHeader);
    } catch (parseError) {
        return res.status(400).json({ error: 'Invalid user info format.' });
    }

    if (!userInfo?.userId || !ObjectId.isValid(userInfo.userId)) {
        return res.status(401).json({ error: 'Invalid user identity.' });
    }

    if (!ObjectId.isValid(bookingId)) {
        return res.status(400).json({ error: 'Invalid bookingId.' });
    }

    if (!process.env.SEAT_RELEASE_QUEUE_NAME) {
        console.error('SEAT_RELEASE_QUEUE_NAME env variable is not set.');
        return res.status(500).json({ error: 'Cancellation service not configured.' });
    }

    const session = await mongoose.startSession();
    try {
        session.startTransaction();

        // Find and validate the booking
        const booking = await Booking.findOne({
            _id: bookingId,
            userId: userInfo.userId,
        }).session(session);

        if (!booking) {
            await session.abortTransaction();
            return res.status(404).json({ error: 'Booking not found or you do not have permission to view it.' });
        }

        // Only confirmed bookings can be cancelled
        if (booking.status !== 'CONFIRMED') {
            await session.abortTransaction();
            return res.status(409).json({ 
                error: `Booking cannot be cancelled. Current status: ${booking.status}. Only CONFIRMED bookings can be cancelled.` 
            });
        }

                // Check if booking cancellation is allowed (2 hours before departure)
        if (booking.journeyStartTime) {
            const currentTime = new Date();
            const oneDaysBeforeDeparture = new Date(booking.journeyStartTime.getTime() - (48 * 60 * 60 * 1000));
            
            if (currentTime >= booking.journeyStartTime) {
                await session.abortTransaction();
                return res.status(409).json({ 
                    error: 'The train has departed and cannot be cancelled.' 
                });
            }

            if (currentTime >= oneDaysBeforeDeparture) {
                await session.abortTransaction();
                return res.status(409).json({ 
                    error: 'The cancellation period is over for this booking.' 
                });
            }
        }

        // Calculate cancellation penalty: min(unitPrice, 200) * numberOfSeats
        // Use the correct fields from the model: unitPrice, basePricePerSeat as fallback
        const basePrice = booking.unitPrice || booking.basePricePerSeat || 0;
        const penaltyPerSeat = Math.min(basePrice, 200);
        const totalPenalty = penaltyPerSeat * booking.numberOfSeats;
        const refundAmount = Math.max(booking.finalPrice - totalPenalty, 0);

        if (refundAmount > 0 && booking.paymentIntentId) {
            console.log(`[API] Initiating refund of ₹${refundAmount} for booking ${bookingId}`);
            try {
                await axios.post(
                    `${process.env.PAYMENT_SERVICE_URL}/process-refund`, {
                        paymentIntentId: booking.paymentIntentId,
                        amount: refundAmount,
                        bookingId: booking._id
                    }, {
                        headers: { 'x-internal-secret': process.env.INTERNAL_API_SECRET }
                    }
                );
                console.log(`[API] Refund call for booking ${bookingId} was successful.`);
            } catch (refundError) {
                console.error(`[API] CRITICAL: Refund failed for booking ${bookingId}. Aborting cancellation.`, refundError.response?.data || refundError.message);
                // Abort the transaction if refund fails
                await session.abortTransaction();
                return res.status(502).json({ error: 'Failed to process refund. Please contact support.' });
            }
        }
        // ------------------------------------

        // Update booking with cancellation details
        booking.status = 'CANCELLED';
        booking.cancellationDate = new Date();
        booking.cancellationPenalty = totalPenalty;
        booking.refundAmount = refundAmount;
        booking.reservationExpiresAt = new Date(Date.now() + 5 * 60 * 1000); // 5 minutes from now

        await booking.save({ session });

        // Send to seat release queue for processing
        const seatReleasePayload = {
            bookingId: booking._id,
            scheduleId: booking.scheduleId,
            coachId: booking.coachId,
            numberOfSeats: booking.numberOfSeats,
            fromIndex: booking.fromIndex,
            toIndex: booking.toIndex,
            reason: 'CANCELLATION'
        };

        sendToQueue(process.env.SEAT_RELEASE_QUEUE_NAME, seatReleasePayload);
        console.log(`[API] Booking ${booking._id} cancelled and sent to seat release queue.`);

        await session.commitTransaction();

        return res.status(200).json({
            message: 'Booking cancelled successfully.',
            bookingId: booking._id,
            status: 'CANCELLED',
            cancellationPenalty: totalPenalty,
            refundAmount: refundAmount,
            originalAmount: booking.finalPrice
        });

    } catch (error) {
        await session.abortTransaction();
        console.error(`[API] Failed to cancel booking ${bookingId}:`, error);
        return res.status(500).json({ error: 'Failed to process cancellation request.' });
    } finally {
        session.endSession();
    }
};




exports.getUserBookings = async (req, res) => {
    const userInfoHeader = req.headers['x-user-info'];

    if (!userInfoHeader) {
        return res.status(401).json({ error: 'Not authorized, no user info provided.' });
    }

    let userInfo;
    try {
        userInfo = JSON.parse(userInfoHeader);
    } catch (parseError) {
        return res.status(400).json({ error: 'Invalid user info format.' });
    }

    if (!userInfo?.userId || !mongoose.Types.ObjectId.isValid(userInfo.userId)) {
        return res.status(401).json({ error: 'Invalid user identity.' });
    }

    try {
        const bookings = await Booking.find({ userId: userInfo.userId })
            .sort({ createdAt: -1 }) // Show newest bookings first
            .lean(); // Use .lean() for better performance as we are not modifying the docs here

        res.status(200).json(bookings);
    } catch (error) {
        console.error("Get user bookings error:", error);
        res.status(500).json({ error: 'Failed to fetch user bookings.' });
    }
};

// Simple revenue endpoint for provider dashboard
exports.getProviderRevenue = async (req, res) => {
    const userInfoHeader = req.headers['x-user-info'];
    
    if (!userInfoHeader) {
        return res.status(401).json({ error: 'Not authorized, no user info provided.' });
    }

    let userInfo;
    try {
        userInfo = JSON.parse(userInfoHeader);
    } catch (parseError) {
        return res.status(400).json({ error: 'Invalid user info format.' });
    }

    if (!userInfo?.userId || userInfo.role !== 'provider') {
        return res.status(403).json({ error: 'Access denied. Provider role required.' });
    }

    const providerId = userInfo.userId;

    try {
        // Get provider's trains
        const providerTrains = await Train.find({ providerId: new ObjectId(providerId) });
        const trainIds = providerTrains.map(train => train._id);

        if (trainIds.length === 0) {
            return res.json({
                success: true,
                revenue: {
                    totalRevenue: 0,
                    totalBookings: 0,
                    confirmedBookings: 0
                }
            });
        }

        // Get revenue from confirmed bookings
        const revenueData = await Booking.aggregate([
            {
                $match: {
                    trainId: { $in: trainIds },
                    status: { $in: ['CONFIRMED', 'RESERVED'] }
                }
            },
            {
                $group: {
                    _id: null,
                    totalRevenue: { $sum: '$finalPrice' },
                    totalBookings: { $sum: 1 }
                }
            }
        ]);

        // Get confirmed bookings count
        const confirmedCount = await Booking.countDocuments({
            trainId: { $in: trainIds },
            status: 'CONFIRMED'
        });

        const result = revenueData[0] || { totalRevenue: 0, totalBookings: 0 };

        res.json({ 
            success: true, 
            revenue: {
                totalRevenue: result.totalRevenue || 0,
                totalBookings: result.totalBookings || 0,
                confirmedBookings: confirmedCount
            }
        });

    } catch (error) {
        console.error('Error fetching provider revenue:', error);
        res.status(500).json({ error: 'Failed to fetch revenue data.' });
    }
};