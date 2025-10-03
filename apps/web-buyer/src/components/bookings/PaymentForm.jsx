import { useState } from 'react';
import { PaymentElement, useStripe, useElements } from '@stripe/react-stripe-js';
import './PaymentForm.css'; // We'll create this CSS file

export const PaymentForm = ({ onPaymentSuccess, onPaymentError }) => {
  const stripe = useStripe();
  const elements = useElements();

  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState(null);

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (!stripe || !elements) {
      // Stripe.js has not yet loaded.
      return;
    }

    setIsLoading(true);
    setErrorMessage(null);

    const { error } = await stripe.confirmPayment({
      elements,
      confirmParams: {
        // This is where you would redirect to a "thank you" page
        // For now, we'll handle the result directly.
      },
      redirect: 'if_required', // This prevents a full-page redirect
    });

    if (error) {
      // This will handle card declines or validation errors.
      setErrorMessage(error.message);
      onPaymentError(error.message);
      setIsLoading(false);
    } else {
      // Payment was successful!
      console.log('Payment Succeeded!');
      onPaymentSuccess();
      setIsLoading(false);
    }
  };

  return (
    <form id="payment-form" onSubmit={handleSubmit}>
      <PaymentElement id="payment-element" />
      <button disabled={isLoading || !stripe || !elements} id="submit" className="pay-button">
        <span id="button-text">
          {isLoading ? <div className="spinner" /> : 'Pay Now'}
        </span>
      </button>
      {/* {errorMessage && <div id="payment-message" className="message error">{errorMessage}</div>} */}
    </form>
  );
};