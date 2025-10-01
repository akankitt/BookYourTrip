import { useState } from 'react';
import { searchForTrains, createBooking } from '../../services/apiClient';
import './TrainSearch.css';

export const TrainSearch = () => {
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [date, setDate] = useState('');
  const [trains, setTrains] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const [bookingMessage, setBookingMessage] = useState('');

  const handleSearch = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);
    setTrains([]);
    setBookingMessage('');
    try {
      // Mocked response for demonstration
      const mockResults = [
        { id: 'T123', name: 'Express One', departureTime: '08:00', arrivalTime: '12:00', price: 50 },
        { id: 'T456', name: 'Rapid Runner', departureTime: '10:30', arrivalTime: '14:30', price: 65 },
      ];
      // In a real scenario, you would use:
      // const results = await searchForTrains({ from, to, date });
      setTrains(mockResults);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to search for trains.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleBookTrain = async (trainId) => {
    setBookingMessage('');
    try {
      const bookingDetails = {
        trainId,
        passengers: [{ name: 'Test User', age: 30 }],
        seatNumbers: ['A1'],
      };
      // In a real scenario, you would use:
      // await createBooking(bookingDetails);
      setBookingMessage(`Mock Booking for train ${trainId} was successful!`);
    } catch (err) {
      setBookingMessage(`Booking failed: ${err.response?.data?.error || 'Please try again.'}`);
    }
  };

  return (
    <div className="train-search-container">
      <h3>Search for Trains</h3>
      <form onSubmit={handleSearch} className="search-form">
        <div className="form-group">
          <label>From</label>
          <input type="text" value={from} onChange={(e) => setFrom(e.target.value)} required />
        </div>
        <div className="form-group">
          <label>To</label>
          <input type="text" value={to} onChange={(e) => setTo(e.target.value)} required />
        </div>
        <div className="form-group">
          <label>Date</label>
          <input type="date" value={date} onChange={(e) => setDate(e.target.value)} required />
        </div>
        <button type="submit" disabled={isLoading}>
          {isLoading ? 'Searching...' : 'Search'}
        </button>
      </form>

      {error && <p className="message error">{error}</p>}
      {bookingMessage && <p className="message success">{bookingMessage}</p>}

      <div className="search-results">
        {trains.length > 0 && (
          <table>
            <thead>
              <tr>
                <th>Train Name</th>
                <th>Departure</th>
                <th>Arrival</th>
                <th>Price</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {trains.map((train) => (
                <tr key={train.id}>
                  <td>{train.name}</td>
                  <td>{train.departureTime}</td>
                  <td>{train.arrivalTime}</td>
                  <td>${train.price}</td>
                  <td>
                    <button className="book-now-button" onClick={() => handleBookTrain(train.id)}>Book Now</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
};
