import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { Profile } from '../components/profile/Profile';
import { TrainSearch } from '../components/search/TrainSearch';
import { UserBookings } from '../components/bookings/UserBookings';
import './HomePage.css';

export const HomePage = () => {
  const { user, logout } = useAuth();
  const [activeView, setActiveView] = useState('search');

  const renderContent = () => {
    switch (activeView) {
      case 'profile':
        return <Profile />;
      case 'bookings':
        return <UserBookings />;
      case 'search':
      default:
        // --- MODIFIED: Pass the setActiveView function as a prop ---
        return <TrainSearch setActiveView={setActiveView} />;
    }
  };

  return (
    <div className="homepage-container">
        {/* ... Your header and nav sections remain the same ... */}
        <header className="dashboard-header">
            <h2>Train Booking System</h2>
            {user && (
                <div className="header-user-info">
                    <span>Welcome, <strong>{user.name}</strong>!</span>
                    <button className="logout-button" onClick={logout}>Logout</button>
                </div>
            )}
        </header>

        {user && (
            <nav className="dashboard-nav">
                <button onClick={() => setActiveView('search')} className={activeView === 'search' ? 'active' : ''}>Search & Book</button>
                <button onClick={() => setActiveView('bookings')} className={activeView === 'bookings' ? 'active' : ''}>My Bookings</button>
                <button onClick={() => setActiveView('profile')} className={activeView === 'profile' ? 'active' : ''}>Profile</button>
            </nav>
        )}

        <main className="dashboard-content">
            <div className="content-wrapper">
                {renderContent()}
            </div>
        </main>

        <footer className="dashboard-footer">
            <p>&copy; {new Date().getFullYear()} Train Booking System. All rights reserved. | Kanpur, Uttar Pradesh</p>
        </footer>
    </div>
  );
};