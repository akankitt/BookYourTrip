import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { Profile } from '../components/profile/Profile';
import { TrainSearch } from '../components/search/TrainSearch';
import { UserBookings } from '../components/bookings/UserBookings';
import './HomePage.css';

export const HomePage = () => {
  const { user, logout } = useAuth();
  const [activeView, setActiveView] = useState('search'); // Default view

  const renderContent = () => {
    switch (activeView) {
      case 'profile':
        return <Profile />;
      case 'bookings':
        return <UserBookings />;
      case 'search':
      default:
        return <TrainSearch />;
    }
  };

  return (
    <div className="homepage-container">
      <header className="dashboard-header">
        <h2>Train Booking System</h2>
        {user && ( // Only show user info and logout if the user is logged in
          <div className="header-user-info">
            <span>Welcome, <strong>{user.name}</strong>!</span>
            <button className="logout-button" onClick={logout}>Logout</button>
          </div>
        )}
      </header>

      {user && ( // Only show the navigation if the user is logged in
        <nav className="dashboard-nav">
          <button onClick={() => setActiveView('search')} className={activeView === 'search' ? 'active' : ''}>
            Search & Book
          </button>
          <button onClick={() => setActiveView('bookings')} className={activeView === 'bookings' ? 'active' : ''}>
            My Bookings
          </button>
          <button onClick={() => setActiveView('profile')} className={activeView === 'profile' ? 'active' : ''}>
            Profile
          </button>
        </nav>
      )}

      <main className="dashboard-content">
        {/* NEW: Wrapper div to center the content on the page */}
        <div className="content-wrapper">
          {renderContent()}
        </div>
      </main>

      {/* NEW: A simple footer to anchor the bottom of the page */}
      <footer className="dashboard-footer">
        <p>&copy; {new Date().getFullYear()} Train Booking System. All rights reserved. | Kanpur, Uttar Pradesh</p>
      </footer>
    </div>
  );
};