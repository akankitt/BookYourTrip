import { useState } from 'react';
import { searchForTrains } from '../../services/apiClient';
import './TrainSearch.css';

export const TrainSearch = () => {
  // State for search form inputs
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);

  // --- NEW: State for search filters ---
  const [dateRange, setDateRange] = useState('0'); // Corresponds to <select> value
  const [acOnly, setAcOnly] = useState(false);
  const [availableOnly, setAvailableOnly] = useState(false);

  // --- NEW: State for sorting controls ---
  const [sortBy, setSortBy] = useState('departure'); // 'departure' is the default
  const [sortOrder, setSortOrder] = useState('asc'); // 'asc' is the default

  // State for API response and UI
  const [resultsByDate, setResultsByDate] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);

  const handleSearch = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);
    setResultsByDate(null);

    try {
      // --- UPDATED: Build search params including the new filters ---
      const searchParams = {
        from: from.trim().toUpperCase(),
        to: to.trim().toUpperCase(),
        date: date,
      };

      // Conditionally add filter params if they are selected/set by the user
      if (dateRange !== '0') {
        searchParams.dateRange = dateRange;
      }
      if (acOnly) {
        searchParams.acOnly = 'true';
      }
      if (availableOnly) {
        searchParams.availableOnly = 'true';
      }

      searchParams.sortBy = sortBy;
      searchParams.sortOrder = sortOrder;

      const response = await searchForTrains(searchParams);

      if (response.success && Object.keys(response.resultsByDate).length > 0) {
        setResultsByDate(response.resultsByDate);
      } else {
        setError('No trains found for the selected route and filters. Please try again.');
      }
    } catch (err) {
      setError(err.response?.data?.error || 'An error occurred while searching for trains.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleBookTrain = (train) => {
    console.log("Booking initiated for schedule:", train.scheduleId);
    // Future booking logic will go here.
  };

  return (
    <div className="train-search-container">
      <h3>Search for Trains</h3>
        <form onSubmit={handleSearch} className="search-form">
          {/* Wrap main inputs in their own div */}
          <div className="main-search-inputs">
            <div className="form-group">
              <label>From</label>
              <input
                type="text"
                value={from}
                onChange={(e) => setFrom(e.target.value)}
                placeholder="Station Code (e.g., CNB)"
                required
              />
            </div>
            <div className="form-group">
              <label>To</label>
              <input
                type="text"
                value={to}
                onChange={(e) => setTo(e.target.value)}
                placeholder="Station Code (e.g., NDLS)"
                required
              />
            </div>
            <div className="form-group">
              <label>Date</label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                required
              />
            </div>
          </div>

          {/* Filter options are in their own div */}
          <div className="filter-options">
            <div className="form-group">
              <label>Date Range</label>
              <select value={dateRange} onChange={(e) => setDateRange(e.target.value)}>
                <option value="0">On selected date only</option>
                <option value="1">± 1 day</option>
                <option value="2">± 2 days</option>
                <option value="3">± 3 days</option>
              </select>
            </div>
            <div className="checkbox-group">
              <input
                type="checkbox"
                id="acOnly"
                checked={acOnly}
                onChange={(e) => setAcOnly(e.target.checked)}
              />
              <label htmlFor="acOnly">AC Coaches Only</label>
            </div>
            <div className="checkbox-group">
              <input
                type="checkbox"
                id="availableOnly"
                checked={availableOnly}
                onChange={(e) => setAvailableOnly(e.target.checked)}
              />
              <label htmlFor="availableOnly">Show Available Only</label>
            </div>
          </div>

          {resultsByDate && (
          <div className="sort-options">
            <div className="form-group">
                <label>Sort By</label>
                <select value={sortBy} onChange={(e) => setSortBy(e.target.value)}>
                    <option value="departure">Departure Time</option>
                    <option value="arrival">Arrival Time</option>
                    <option value="duration">Journey Duration</option>
                    <option value="price">Price</option>
                </select>
            </div>
            <div className="form-group">
                <label>Order</label>
                <select value={sortOrder} onChange={(e) => setSortOrder(e.target.value)}>
                    <option value="asc">Ascending</option>
                    <option value="desc">Descending</option>
                </select>
            </div>
            <button type="submit" className="resort-button" disabled={isLoading}>
                Apply Sort
            </button>
          </div>
        )}

          <button type="submit" class = "search-button" disabled={isLoading}>
            {isLoading ? 'Searching...' : 'Search'}
          </button>
        </form>

      {isLoading && <p className="message">Loading results...</p>}
      {error && <p className="message error">{error}</p>}

      <div className="search-results">
        {/* The existing rendering logic already handles multiple dates, so it works perfectly with dateRange */}
        {resultsByDate && Object.keys(resultsByDate).length > 0 && (
          Object.keys(resultsByDate).sort().map(journeyDate => (
            <div key={journeyDate} className="date-group">
              <h4>
                Showing trains for: {new Date(journeyDate).toLocaleDateString('en-IN', { timeZone: 'UTC', weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
              </h4>
              <table>
                <thead>
                  <tr>
                    <th>Train</th>
                    <th>Departs</th>
                    <th>Arrives</th>
                    <th>Duration</th>
                    <th>Lowest Price</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {resultsByDate[journeyDate].map((train) => {
                    const lowestPrice = train.coaches.length > 0
                      ? Math.min(...train.coaches.map(c => c.price).filter(p => p !== null))
                      : null;

                    return (
                      <tr key={train.scheduleId}>
                        <td>
                          <div className="train-name">{train.trainName}</div>
                          <div className="train-number">{train.trainNumber}</div>
                        </td>
                        <td>{train.from.departureTime} ({train.from.stationCode})</td>
                        <td>{train.to.arrivalTime} ({train.to.stationCode})</td>
                        <td>{train.journeyDurationFormatted}</td>
                        <td>
                          {lowestPrice !== null && isFinite(lowestPrice) ? `₹${lowestPrice.toFixed(2)}` : 'N/A'}
                        </td>
                        <td>
                          <button
                            className="book-now-button"
                            onClick={() => handleBookTrain(train)}
                          >
                            Book Now
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ))
        )}
      </div>
    </div>
  );
};