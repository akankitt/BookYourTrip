import { useState, useEffect } from 'react';
import { getUserBookings, cancelBooking } from '../../services/apiClient';
import { PaymentModal } from './PaymentModal';
import { Toast } from '../search/SuccessToast'; // <-- 1. Import the Toast component
import './UserBookings.css';

export const UserBookings = () => {
  const [bookings, setBookings] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  
  const [paymentModalBooking, setPaymentModalBooking] = useState(null);
  const [processingPaymentFor, setProcessingPaymentFor] = useState(null);

  // --- 2. Add state for the toast notification ---
  const [toast, setToast] = useState(null);

  const fetchBookings = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const userBookings = await getUserBookings();
      setBookings(userBookings || []);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to fetch bookings.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchBookings();
  }, []);

  const handleCancel = async (bookingId) => {
    if (window.confirm('Are you sure you want to cancel this booking?')) {
      try {
        await cancelBooking(bookingId);
        setToast({ message: 'Booking cancelled successfully!', type: 'success' });
        fetchBookings();
      } catch (err) {
        setToast({ message: err.response?.data?.error || 'Failed to cancel booking.', type: 'error' });
      }
    }
  };

  // const handleCancel = async (bookingId) => {
  //   if (window.confirm('Are you sure you want to cancel this booking? A cancellation fee may apply.')) {
  //     setProcessingCancellationFor(bookingId); // Disable button
  //     try {
  //       await cancelBooking(bookingId);
  //       setToast({ message: 'Booking cancelled successfully!', type: 'success' });
  //       fetchBookings(); // Refresh the list to show the 'CANCELLED' status
  //     } catch (err) {
  //       setToast({ message: err.response?.data?.error || 'Failed to cancel booking.', type: 'error' });
  //     } finally {
  //       setProcessingCancellationFor(null); // Re-enable button
  //     }
  //   }
  // };

  // const handleCancel = async (bookingId) => {
  //   if (window.confirm('Are you sure you want to cancel this booking? A cancellation fee may apply.')) {
      
  //     try {
  //       // The backend returns a success message and the new status
  //       const response = await cancelBooking(bookingId);
  //       setToast({ message: response.message || 'Booking cancelled successfully!', type: 'success' });
        
        // --- THIS IS THE IMPROVEMENT ---
        // Update the state locally instead of re-fetching everything
  //       setBookings(currentBookings =>
  //         currentBookings.map(booking =>
  //           booking._id === bookingId ? { ...booking, status: 'CANCELLED' } : booking
  //         )
  //       );
  //       // fetchBookings(); // You can remove this or keep it as a fallback sync

  //     } catch (err) {
  //       setToast({ message: err.response?.data?.error || 'Failed to cancel booking.', type: 'error' });
  //     } 
  //   }
  // };

  const handlePayNowClick = (booking) => {
    setProcessingPaymentFor(booking._id);
    setPaymentModalBooking(booking);
  };

  // --- 3. Update the success handler to use the toast ---
  const handlePaymentSuccess = () => {
    setPaymentModalBooking(null);
    setProcessingPaymentFor(null);
    setToast({ message: 'Payment Successful! Your booking is confirmed.', type: 'success' });
    fetchBookings(); // Refresh the booking list
  };

  const handleClosePaymentModal = () => {
    setPaymentModalBooking(null);
    setProcessingPaymentFor(null);
  };

  if (isLoading && !paymentModalBooking) return <p className="message loading">Loading your bookings...</p>;
  if (error) return <p className="message error">{error}</p>;

  return (
    <div className="user-bookings-container">
      {/* --- 4. Render the toast when it's active --- */}
      {toast && (
        <Toast 
          message={toast.message} 
          type={toast.type} 
          onClose={() => setToast(null)} 
        />
      )}

      <h3>Your Bookings</h3>
      {bookings.length === 0 ? (
        <p>You have no bookings.</p>
      ) : (
        <div className="table-responsive">
          <table>
            <thead>
              <tr>
                <th>Booking ID</th><th>Train ID</th><th>From</th><th>To</th><th>Date</th><th>Seats</th><th>Price</th><th>Status</th><th>Action</th>
              </tr>
            </thead>
            <tbody>
              {bookings.map((booking) => (
                <tr key={booking._id}>
                  <td data-label="Booking ID">{booking._id}</td>
                  <td data-label="Train ID">{booking.trainId}</td>
                  <td data-label="From">{booking.fromStationCode}</td>
                  <td data-label="To">{booking.toStationCode}</td>
                  <td data-label="Date">{new Date(booking.createdAt).toLocaleDateString()}</td>
                  <td data-label="Seats">{booking.numberOfSeats}</td>
                  <td data-label="Price">₹{booking.finalPrice.toFixed(2)}</td>
                  <td data-label="Status">
                    <span className={`status ${booking.status?.toLowerCase()}`}>{booking.status}</span>
                  </td>
                  <td data-label="Action">
                    {booking.status === 'CONFIRMED' && (
                      <button className="cancel-button" onClick={() => handleCancel(booking._id)}>Cancel</button>
                    )}
                    {booking.status === 'RESERVED' && (
                      <button 
                        className="pay-button" 
                        onClick={() => handlePayNowClick(booking)}
                        disabled={processingPaymentFor !== null}
                      >
                        {processingPaymentFor === booking._id ? 'Processing...' : 'Pay Now'}
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {paymentModalBooking && (
        <PaymentModal
          booking={paymentModalBooking}
          onClose={handleClosePaymentModal}
          onPaymentSuccess={handlePaymentSuccess}
        />
      )}
    </div>
  );
};