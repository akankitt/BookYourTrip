import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { searchForTrains } from '../../services/apiClient';
import { BookingModal } from '../bookings/BookingModal';
import { Toast } from './SuccessToast';
import './TrainSearch.css';

const stationCodeMapping = {
    // Major Hubs
    "delhi": "NDLS",
    "new delhi": "NDLS",
    "kolkata": "HWH",
    "howrah": "HWH",
    "mumbai": "CSTM",
    "mumbai cst": "CSTM",
    "chhatrapati shivaji terminus": "CSTM",
    "mumbai central": "BCT",
    "chennai": "MAS",
    "chennai central": "MAS",
    "bangalore": "SBC",
    "bengaluru": "SBC",
    "krantivira sangolli rayanna": "SBC",
    "hyderabad": "SC",
    "secunderabad": "SC",

    // Tier 1 & 2 Cities
    "pune": "PUNE",
    "ahmedabad": "ADI",
    "jaipur": "JP",
    "lucknow": "LKO",
    "kanpur": "CNB",
    "nagpur": "NGP",
    "bhopal": "BPL",
    "patna": "PNBE",
    "agra": "AGC",
    "varanasi": "BSB",
    "surat": "ST",
    "vadodara": "BRC",
    "indore": "INDB",
    "ludhiana": "LDH",
    "amritsar": "ASR",
    "visakhapatnam": "VSKP",
    "vijayawada": "BZA",
    "coimbatore": "CBE",
    "madurai": "MDU",
    "thiruvananthapuram": "TVC",
    "trivandrum": "TVC",
    "kochi": "ERS",
    "ernakulam": "ERS",
    "guwahati": "GHY",
    "bhubaneswar": "BBS",
    "ranchi": "RNC",
    "jamshedpur": "TATA",
    "tatanagar": "TATA",
    "dhanbad": "DHN",
    "raipur": "R",
    "bilaspur": "BSP",
    "jabalpur": "JBP",
    "gwalior": "GWL",
    "jodhpur": "JU",
    "udaipur": "UDZ",
    "ajmer": "AII",
    "kota": "KOTA",
    "chandigarh": "CDG",
    "dehradun": "DDN",
    "haridwar": "HW",
    "allahabad": "PRYJ",
    "prayagraj": "PRYJ",
    "gorakhpur": "GKP",
    "meerut": "MTC",
    "ghaziabad": "GZB",
    "nasik": "NK",
    "aurangabad": "AWB",
    "solapur": "SUR",
    "hubli": "UBL",
    "mysore": "MYS",
    "mysuru": "MYS",
    "mangaluru": "MAQ",
    "mangalore": "MAQ",
    "calicut": "CLT",
    "kozhikode": "CLT",
    "salem": "SA",
    "tiruchirappalli": "TPJ",
    "trichy": "TPJ",
    "bikaner": "BKN",
    "jaisalmer": "JSM",
    "shimla": "SML",
    "jammu": "JAT",
    "srinagar": "SINA",
    
    // Important Junctions & Towns
    "itarsi": "ET",
    "jhansi": "JHS",
    "katni": "KTE",
    "mughalsarai": "DDU",
    "pandit deen dayal upadhyaya": "DDU",
    "kharagpur": "KGP",
    "asansol": "ASN",
    "gaya": "GAYA",
    "barauni": "BJU",
    "samastipur": "SPJ",
    "hajipur": "HJP",
    "sonpur": "SEE",
    "tundla": "TDL",
    "mathura": "MTJ",
    "aligarh": "ALJN",
    "bareilly": "BE",
    "moradabad": "MB",
    "saharanpur": "SRE",
    "ambala": "UMB",
    "panipat": "PNP",
    "rohtak": "ROK",
    "bhatinda": "BTI",
    "firozpur": "FZR",
    "pathankot": "PTK",
    "anand vihar": "ANVT",
    "delhi sarai rohilla": "DEE",
    "hazrat nizamuddin": "NZM",
    "lokmanya tilak terminus": "LTT",
    "bandra terminus": "BDTS",
    "dadar": "DR",
    "kalyan": "KYN",
    "panvel": "PNVL",
    "vasai road": "BSR",
    "igalpuri": "IGP",
    "manmad": "MMR",
    "bhusaval": "BSL",
    "khandwa": "KNW",
    "akola": "AK",
    "wardha": "WR",
    "gondia": "G",
    "durg": "DURG",
    "cuttack": "CTC",
    "puri": "PURI",
    "sambalpur": "SBP",
    "kazipet": "KZJ",
    "warangal": "WL",
    "guntur": "GNT",
    "nellore": "NLR",
    "renigunta": "RU",
    "tirupati": "TPTY",
    "katpadi": "KPD",
    "vellore": "KPD",
    "jolarpettai": "JTJ",
    "erode": "ED",
    "palakkad": "PGT",
    "thrissur": "TCR",
    "kollam": "QLN",
    "kanyakumari": "CAPE",
};

export const TrainSearch = () => {
  const navigate = useNavigate();
  
  // Create sorted station options for dropdown
  const stationOptions = Object.keys(stationCodeMapping)
    .sort()
    .map(cityName => ({
      label: `${cityName.toUpperCase()} (${stationCodeMapping[cityName]})`,
      value: stationCodeMapping[cityName],
      cityName: cityName
    }));

  // State for search form inputs
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);

  // State for filters
  const [dateRange, setDateRange] = useState('0');
  const [acOnly, setAcOnly] = useState(false);
  const [availableOnly, setAvailableOnly] = useState(false);

  // State for sorting controls
  const [sortBy, setSortBy] = useState('departure');
  const [sortOrder, setSortOrder] = useState('asc');

  // State for API response and UI
  const [resultsByDate, setResultsByDate] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);

  // State to track the currently expanded train details
  const [expandedTrainId, setExpandedTrainId] = useState(null);

  // State for booking modal
  const [bookingModalData, setBookingModalData] = useState(null);

  // State for managing the toast notification
  const [toast, setToast] = useState(null); // e.g., { message: 'Success!', type: 'success' }

  const handleSearch = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);
    setResultsByDate(null);
    setExpandedTrainId(null); // Collapse any open details on new search

    try {
      const searchParams = {
        from: from,
        to: to,
        date,
        dateRange,
        acOnly: acOnly ? 'true' : undefined,
        availableOnly: availableOnly ? 'true' : undefined,
        sortBy,
        sortOrder,
      };
      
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

  // Handler to toggle the expanded view for a train
  const handleToggleDetails = (scheduleId) => {
    setExpandedTrainId(currentId => (currentId === scheduleId ? null : scheduleId));
  };

  // This function opens the booking modal
  const handleOpenBookingModal = (train, coach) => {
    setBookingModalData({ train, coach });
  };

  // Handler for when a booking is successfully created and paid for
  const handleBookingSuccess = (response) => {
    setBookingModalData(null); // Close the modal
    
    // Show the success toast
    setToast({ message: `Booking successful! ID: ${response.bookingId}`, type: 'success' });

    // Redirect to "My Bookings" page after 2 seconds
    setTimeout(() => {
      navigate('/bookings');
    }, 2000);
  };

  // Function to swap From and To stations
  const handleSwapStations = () => {
    const temp = from;
    setFrom(to);
    setTo(temp);
  };

  // Function to check if all required fields are filled
  const isFormComplete = () => {
    return from !== '' && to !== '' && date !== '';
  };

  return (
    <div className="train-search-container">
      {/* Conditionally render the toast notification */}
      {toast && (
        <Toast 
          message={toast.message} 
          type={toast.type} 
          onClose={() => setToast(null)} 
        />
      )}

      <h3>Search for Trains</h3>
      <form onSubmit={handleSearch} className="search-form">
        <div className="main-search-inputs">
          <div className="form-group">
            <label>From</label>
            <select
              value={from}
              onChange={(e) => setFrom(e.target.value)}
              required
            >
              <option value="">Select departure city</option>
              {stationOptions.map((station) => (
                <option key={station.value} value={station.value}>
                  {station.label}
                </option>
              ))}
            </select>
          </div>
          
          <div className="swap-button-container">
            <button 
              type="button" 
              onClick={handleSwapStations} 
              className="swap-button"
              title="Swap departure and destination cities"
              disabled={!from && !to}
            >
              ⇄
            </button>
          </div>
          
          <div className="form-group">
            <label>To</label>
            <select
              value={to}
              onChange={(e) => setTo(e.target.value)}
              required
            >
              <option value="">Select destination city</option>
              {stationOptions.map((station) => (
                <option key={station.value} value={station.value}>
                  {station.label}
                </option>
              ))}
            </select>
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
                <option value="departure">Departure</option>
                <option value="arrival">Arrival</option>
                <option value="duration">Duration</option>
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
        
        <button 
          type="submit" 
          className={`main-search-button ${isFormComplete() ? 'form-complete' : ''}`} 
          disabled={isLoading}
        >
          {isLoading ? 'Searching...' : 'Search'}
        </button>
      </form>

      {isLoading && <p className="message">Loading results...</p>}
      {error && <p className="message error">{error}</p>}

      <div className="search-results">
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
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {resultsByDate[journeyDate].map((train) => (
                    <React.Fragment key={train.scheduleId}>
                      <tr>
                        <td>
                          <div className="train-name">{train.trainName}</div>
                          <div className="train-number">{train.trainNumber}</div>
                        </td>
                        <td>{train.from.departureTime} ({train.from.stationCode})</td>
                        <td>{train.to.arrivalTime} ({train.to.stationCode})</td>
                        <td>{train.journeyDurationFormatted}</td>
                        <td>
                          <button
                            className="view-details-button"
                            onClick={() => handleToggleDetails(train.scheduleId)}
                          >
                            {expandedTrainId === train.scheduleId ? 'Hide Details' : 'View Availability'}
                          </button>
                        </td>
                      </tr>
                      {expandedTrainId === train.scheduleId && (
                        <tr className="coach-details-row">
                          <td colSpan="5">
                            <div className="coach-details-container">
                              {train.coaches.map((coach) => (
                                <div key={coach.coachId} className="coach-item">
                                  <div className="coach-id">{coach.coachId}</div>
                                  <div className="coach-type">{coach.type}</div>
                                  <div className="coach-availability">
                                    {coach.seatsLeft > 0 ? `${coach.seatsLeft} Seats Available` : 'Not Available'}
                                  </div>
                                  <div className="coach-price">₹{coach.price.toFixed(2)}</div>
                                  <button
                                    className="book-coach-button"
                                    onClick={() => handleOpenBookingModal(train, coach)}
                                    disabled={coach.seatsLeft <= 0}
                                  >
                                    Book
                                  </button>
                                </div>
                              ))}
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  ))}
                </tbody>
              </table>
            </div>
          ))
        )}
      </div>
      
      {bookingModalData && (
        <BookingModal
          bookingData={bookingModalData}
          onClose={() => setBookingModalData(null)}
          onBookingSuccess={handleBookingSuccess}
        />
      )}
    </div>
  );
};