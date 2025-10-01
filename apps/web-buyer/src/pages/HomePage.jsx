import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { searchSchedules } from '../services/apiClient';
import SearchForm from '../components/SearchForm';
import ScheduleList from '../components/ScheduleList';
import BookingModal from '../components/BookingModal';
import styles from './HomePage.module.css';

export const HomePage = () => {
  const { user, logout } = useAuth();
  
  // State for search results
  const [schedules, setSchedules] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);

  // State to manage the booking modal
  const [isBookingModalOpen, setIsBookingModalOpen] = useState(false);
  const [scheduleToBook, setScheduleToBook] = useState(null); // Data for the selected schedule
  const [searchCriteria, setSearchCriteria] = useState(null); // Store from/to for the modal

  const handleSearch = async (criteria) => {
    setIsLoading(true);
    setError(null);
    setSchedules([]);
    try {
      const results = await searchSchedules(criteria);
      setSchedules(results);
      setSearchCriteria(criteria); // Save search criteria
      if (results.length === 0) {
        setError("No trains found for the selected route and date.");
      }
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to perform search.');
    } finally {
      setIsLoading(false);
    }
  };

  // --- Modal Handlers ---
  const handleOpenBookingModal = (schedule) => {
    if (!user) {
        alert("Please log in to book tickets.");
        // Optionally, trigger a login modal here
        return;
    }
    setScheduleToBook(schedule);
    setIsBookingModalOpen(true);
  };

  const handleCloseBookingModal = () => {
    setIsBookingModalOpen(false);
    setScheduleToBook(null);
  };

  return (
    <div className={styles.container}>
      <header className={styles.header}>
        <h1>Book Your Ticket</h1>
        {user ? (
            <div>
                <span>Welcome, <strong>{user.name}</strong></span>
                <button className={styles.logoutButton} onClick={logout}>Logout</button>
            </div>
        ) : (
            <div>{/* Login/Signup Buttons */}</div>
        )}
      </header>
      
      <main>
        <SearchForm onSearch={handleSearch} isLoading={isLoading} />
        
        {isLoading && <p className={styles.message}>Searching for trains...</p>}
        {error && <p className={`${styles.message} ${styles.error}`}>{error}</p>}
        
        {schedules.length > 0 && (
          <ScheduleList 
            schedules={schedules}
            onBook={handleOpenBookingModal}
          />
        )}
      </main>

      {isBookingModalOpen && (
        <BookingModal 
          schedule={scheduleToBook}
          searchCriteria={searchCriteria}
          user={user}
          onClose={handleCloseBookingModal}
        />
      )}
    </div>
  );
};

export default HomePage;