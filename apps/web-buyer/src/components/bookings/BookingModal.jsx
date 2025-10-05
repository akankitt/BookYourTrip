import { useState } from 'react';
import { createBooking, initiatePaymentForBooking } from '../../services/apiClient';
import { PaymentForm } from './PaymentForm';

// --- NEW: Import Stripe libraries ---
import { loadStripe } from '@stripe/stripe-js';
import { Elements } from '@stripe/react-stripe-js';

import './BookingModal.css';

// --- NEW: Initialize Stripe outside the component ---
// Use the same publishable key from your .env file
const stripePromise = loadStripe(import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY);


export const BookingModal = ({ bookingData, onClose, onBookingSuccess }) => {
  const { train, coach } = bookingData;

  const [step, setStep] = useState('confirm'); // Steps: 'confirm', 'initiate', 'pay'
  const [bookingResponse, setBookingResponse] = useState(null);
  const [paymentResponse, setPaymentResponse] = useState(null); 

  const [numberOfSeats, setNumberOfSeats] = useState(1);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  const handleConfirmBooking = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    setError('');
    const bookingPayload = {
      trainId: train.trainId, scheduleId: train.scheduleId, fromIndex: train.from.index, toIndex: train.to.index, fromStationCode: train.from.stationCode, toStationCode: train.to.stationCode, coachId: coach.coachId, numberOfSeats: parseInt(numberOfSeats, 10),
    };
    try {
      const response = await createBooking(bookingPayload);
      setBookingResponse(response);
      setStep('initiate');
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to reserve seats.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleInitiatePayment = async () => {
    setIsLoading(true);
    setError('');
    try {
      const response = await initiatePaymentForBooking(bookingResponse.bookingId);
      setPaymentResponse(response);
      setStep('pay');
    } catch (err) {
      setError(err.response?.data?.error || 'Could not initiate payment.');
    } finally {
      setIsLoading(false);
    }
  };

  const handlePaymentSuccess = () => {
    onBookingSuccess(bookingResponse);
  };

  const renderContent = () => {
    // --- STEP 3: SHOW STRIPE PAYMENT FORM ---
    if (step === 'pay') {
      // The clientSecret is required by the Elements provider
      const options = {
        clientSecret: paymentResponse.paymentClientSecret,
        appearance: { theme: 'stripe' }, // Optional: use Stripe's default theme
      };

      return (
        <>
          <h3>Complete Your Payment</h3>
          <div className="booking-summary">
            <p><strong>Total Amount:</strong> ₹{bookingResponse.finalPrice.toFixed(2)}</p>
          </div>
          {/* --- MODIFIED: Wrap PaymentForm in a new Elements provider --- */}
          <Elements stripe={stripePromise} options={options}>
            <PaymentForm
              onPaymentSuccess={handlePaymentSuccess}
              onPaymentError={(msg) => setError(msg)}
            />
          </Elements>
        </>
      );
    }

    // --- STEP 2: SHOW "PROCEED TO PAYMENT" ---
    if (step === 'initiate') {
      return (
        <>
          <h3>Reservation Successful!</h3>
          <div className="booking-summary">
            <p>Your booking request has been accepted. Complete the payment to confirm your seats.</p>
            <p><strong>Booking ID:</strong> {bookingResponse.bookingId}</p>
          </div>
          <div className="price-display">
            Final Amount to Pay: <strong>₹{bookingResponse.finalPrice.toFixed(2)}</strong>
          </div>
          {error && <p className="message error">{error}</p>}
          <button onClick={handleInitiatePayment} className="confirm-booking-button" disabled={isLoading}>
            {isLoading ? 'Connecting to Payment Gateway...' : 'Proceed to Payment'}
          </button>
        </>
      );
    }

    // --- STEP 1: SHOW INITIAL CONFIRMATION (Default) ---
    const totalPrice = (coach.price * numberOfSeats).toFixed(2);
    return (
      <>
        <h3>Confirm Your Booking</h3>
        <div className="booking-summary">
          <p><strong>Train:</strong> {train.trainName} ({train.trainNumber})</p>
          <p><strong>Route:</strong> {train.from.stationCode} → {train.to.stationCode}</p>
          <p><strong>Coach:</strong> {coach.type}</p>
        </div>
        <form onSubmit={handleConfirmBooking}>
          <div className="form-group"><label htmlFor="numberOfSeats">Number of Seats (Max: {coach.seatsLeft})</label><input type="number" id="numberOfSeats" value={numberOfSeats} onChange={(e) => setNumberOfSeats(e.target.value)} min="1" max={coach.seatsLeft} required /></div>
          <div className="price-display">Total Price: <strong>₹{totalPrice}</strong></div>
          {error && <p className="message error">{error}</p>}
          <button type="submit" className="confirm-booking-button" disabled={isLoading}>{isLoading ? 'Processing...' : 'Confirm & Book'}</button>
        </form>
      </>
    );
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <button className="close-button" onClick={onClose}>&times;</button>
        {renderContent()}
      </div>
    </div>
  );
};