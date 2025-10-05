import { useState, useEffect } from 'react';
import { getUserBookings, cancelBooking } from '../../services/apiClient';
import './UserBookings.css';

export const UserBookings = () => {
  const [bookings, setBookings] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  // Function to fetch bookings, reusable for initial load and refresh
  const fetchBookings = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const userBookings = await getUserBookings();
      setBookings(userBookings || []); // Ensure bookings is always an array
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
        // Refresh the list of bookings after a successful cancellation
        fetchBookings();
      } catch (err) {
        alert(err.response?.data?.error || 'Failed to cancel booking.');
      }
    }
  };

  if (isLoading) return <p className="message loading">Loading your bookings...</p>;
  if (error) return <p className="message error">{error}</p>;

  return (
    <div className="user-bookings-container">
      <h3>Your Bookings</h3>
      {bookings.length === 0 ? (
        <p>You have no bookings.</p>
      ) : (
        <div className="table-responsive">
          <table>
            <thead>
              <tr>
                <th>Booking ID</th>
                <th>Train ID</th>
                <th>From</th>
                <th>To</th>
                <th>Date</th>
                <th>Seats</th>
                <th>Price</th>
                <th>Status</th>
                <th>Action</th>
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
                  <td data-label="Price">{booking.finalPrice.toFixed(2)} Rs</td>
                  <td data-label="Status">
                    <span className={`status ${booking.status?.toLowerCase()}`}>{booking.status}</span>
                  </td>
                  <td data-label="Action">
                    {booking.status === 'CONFIRMED' && (
                      <button className="cancel-button" onClick={() => handleCancel(booking._id)}>Cancel</button>
                    )}
                    {booking.status === 'RESERVED' && (
                      <button className="pay-button" onClick={() => alert('Payment functionality to be implemented.')}>Pay Now</button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
