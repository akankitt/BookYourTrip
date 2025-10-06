import React, { useState, useEffect, useRef } from 'react'; // <-- Import useRef
import { initiatePaymentForBooking } from '../../services/apiClient';
import { PaymentForm } from './PaymentForm';
import { loadStripe } from '@stripe/stripe-js';
import { Elements } from '@stripe/react-stripe-js';
import './BookingModal.css';

const stripePromise = loadStripe(import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY);

export const PaymentModal = ({ booking, onClose, onPaymentSuccess }) => {
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [paymentIntent, setPaymentIntent] = useState(null);

  // --- NEW: Ref to prevent double-invocation in Strict Mode ---
  const effectRan = useRef(false);

  useEffect(() => {
    // In development, this check prevents the double-call from Strict Mode
    if (effectRan.current === true) {
      return;
    }
    
    if (!booking?._id) return;

    const fetchPaymentIntent = async () => {
      setIsLoading(true);
      setError('');
      try {
        const response = await initiatePaymentForBooking(booking._id);
        setPaymentIntent(response);
      } catch (err) {
        setError(err.response?.data?.error || 'Could not connect to the payment gateway.');
      } finally {
        setIsLoading(false);
      }
    };

    fetchPaymentIntent();

    // --- NEW: Cleanup function to set the ref ---
    // This runs on unmount, so the second mount in Strict Mode will be skipped.
    return () => {
      effectRan.current = true;
    };
  }, [booking._id]); // Dependency array remains the same

  const renderContent = () => {
    if (isLoading) {
      return (
        <>
          <h3>Connecting to Payment Gateway...</h3>
          <div className="spinner" style={{ margin: '2rem auto' }}></div>
          <p style={{ textAlign: 'center' }}>Please wait while we prepare your payment.</p>
        </>
      );
    }
    if (error) {
      return (
        <>
          <h3>Payment Error</h3>
          <p className="message error">{error}</p>
        </>
      );
    }
    if (paymentIntent?.paymentClientSecret) {
      const options = {
        clientSecret: paymentIntent.paymentClientSecret,
        appearance: { theme: 'stripe' },
      };
      return (
        <>
          <h3>Complete Your Payment</h3>
          <div className="booking-summary">
            <p><strong>Booking ID:</strong> {booking._id}</p>
            <p><strong>Total Amount:</strong> ₹{booking.finalPrice.toFixed(2)}</p>
          </div>
          <Elements stripe={stripePromise} options={options}>
            <PaymentForm
              onPaymentSuccess={onPaymentSuccess}
              onPaymentError={(msg) => setError(msg)}
            />
          </Elements>
        </>
      );
    }
    return <p className="message error">Could not initialize payment form.</p>;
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