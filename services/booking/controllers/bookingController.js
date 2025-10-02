const Booking = require('../models/bookingModel');
const { sendToQueue } = require('../services/queue');
const axios = require('axios');

exports.createBooking = async (req, res) => {
    // This function is likely correct, but we'll use the new import for consistency.
    const { trainId, scheduleId, fromIndex, toIndex, fromStationCode, toStationCode, coachId, numberOfSeats } = req.body;
    const userInfo = JSON.parse(req.headers['x-user-info']);
    
    try {
        const booking = await Booking.create({
            userId: userInfo.userId, trainId, scheduleId, fromIndex, toIndex, 
            fromStationCode, toStationCode, coachId, numberOfSeats, status: 'PENDING'
        });

        sendToQueue(process.env.BOOKING_QUEUE_NAME, { bookingId: booking._id });
        console.log(`[API] Booking request ${booking._id} accepted and sent to queue.`);

        res.status(202).json({
            message: "Booking request received. A seat is being reserved for you.",
            bookingId: booking._id
        });
    } catch (error) {
        console.error("Booking initiation error:", error);
        res.status(500).json({ error: 'Failed to initiate booking process.' });
    }
};

exports.getBookingStatus = async (req, res) => {
    const { bookingId } = req.params;
    const userInfoHeader = req.headers['x-user-info'];

    // Add a safety check for the header
    if (!userInfoHeader) {
        return res.status(401).json({ error: 'Not authorized, no user info provided.' });
    }
    const userInfo = JSON.parse(userInfoHeader);

    try {
        // Now that 'Booking' is correctly imported, this line will work.
        const booking = await Booking.findById(bookingId).lean();
        if (!booking) return res.status(404).json({ error: 'Booking not found.' });
        
        if (booking.userId.toString() !== userInfo.userId) {
            return res.status(403).json({ error: 'Forbidden: You can only view your own bookings.' });
        }
        
        if (booking.status === 'RESERVED' && !booking.paymentIntentId) {
            console.log(`[API] Booking ${bookingId} is RESERVED. Initiating payment intent.`);
            try {
                const paymentResponse = await axios.post(
                    `${process.env.PAYMENT_SERVICE_URL}/create-intent`,
                    { bookingId: booking._id, amount: booking.finalPrice },
                    { headers: { 'x-internal-secret': process.env.INTERNAL_API_SECRET } }
                );
                
                await Booking.findByIdAndUpdate(bookingId, { 
                    paymentIntentId: paymentResponse.data.paymentIntentId 
                });
                return res.json({ 
                    ...booking, 
                    paymentClientSecret: paymentResponse.data.clientSecret 
                });
            } catch (paymentError) {
                console.error(`[API] Failed to create payment intent for ${bookingId}:`, paymentError);
                return res.status(500).json({ error: 'Failed to initiate payment.' });
            }
        }
        res.status(200).json(booking);
    } catch (error) {
        console.error("Get booking status error:", error);
        res.status(500).json({ error: 'Failed to fetch booking status.' });
    }
};