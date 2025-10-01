import { useState, useEffect } from 'react';
import { getUserBookings, cancelBooking } from '../../services/apiClient';
import './UserBookings.css';

export const UserBookings = () => {
  const [bookings, setBookings] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchBookings = async () => {
      try {
        // Mocked response for demonstration
        const mockBookings = [
          { id: 'B001', train: { name: 'Express One' }, bookingDate: new Date(), seatNumbers: ['A1', 'A2'], status: 'Confirmed' },
          { id: 'B002', train: { name: 'City Link' }, bookingDate: new Date(), seatNumbers: ['C5'], status: 'Completed' },
          { id: 'B003', train: { name: 'Rapid Runner' }, bookingDate: new Date(), seatNumbers: ['B3'], status: 'Cancelled' },
        ];
        // In a real scenario, you would use:
        // const userBookings = await getUserBookings();
        setBookings(mockBookings);
      } catch (err) {
        setError(err.response?.data?.error || 'Failed to fetch bookings.');
      } finally {
        setIsLoading(false);
      }
    };
    fetchBookings();
  }, []);

  const handleCancel = async (bookingId) => {
    if (window.confirm('Are you sure you want to cancel this booking?')) {
        try {
            // In a real scenario, you would use:
            // await cancelBooking(bookingId);
            setBookings(bookings.map(b => b.id === bookingId ? { ...b, status: 'Cancelled' } : b));
        } catch (err) {
            alert('Failed to cancel booking.');
        }
    }
  };

  if (isLoading) return <p>Loading your bookings...</p>;
  if (error) return <p className="message error">{error}</p>;

  return (
    <div className="user-bookings-container">
      <h3>Your Bookings</h3>
      {bookings.length === 0 ? (
        <p>You have no bookings.</p>
      ) : (
        <table>
          <thead>
            <tr>
              <th>Booking ID</th>
              <th>Train Name</th>
              <th>Date</th>
              <th>Seats</th>
              <th>Status</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {bookings.map((booking) => (
              <tr key={booking.id}>
                <td>{booking.id}</td>
                <td>{booking.train?.name}</td>
                <td>{new Date(booking.bookingDate).toLocaleDateString()}</td>
                <td>{booking.seatNumbers.join(', ')}</td>
                <td><span className={`status ${booking.status.toLowerCase()}`}>{booking.status}</span></td>
                <td>
                  {booking.status === 'Confirmed' && (
                    <button className="cancel-button" onClick={() => handleCancel(booking.id)}>Cancel</button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
};
