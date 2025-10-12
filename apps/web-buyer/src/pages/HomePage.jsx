import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { Profile } from '../components/profile/Profile';
import { TrainSearch } from '../components/search/TrainSearch';
import { UserBookings } from '../components/bookings/UserBookings';
import { AgentChat } from '../components/chat/AgentChat'; // <-- Import the new Agent component
import './HomePage.css';

export const HomePage = () => {
  const { user, logout } = useAuth();
  const [activeView, setActiveView] = useState('search');

  const renderContent = () => {
    switch (activeView) {
      case 'agent': // <-- Add new case for the agent
        return <AgentChat />;
      case 'profile':
        return <Profile />;
      case 'bookings':
        return <UserBookings />;
      case 'search':
      default:
        return <TrainSearch setActiveView={setActiveView} />;
    }
  };

  return (
    <div className="homepage-container">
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
                <button onClick={() => setActiveView('search')} className={activeView === 'search' ? 'active' : ''}>
                  Search & Book
                </button>
                {/* --- NEW: Button for the AI Agent --- */}
                <button onClick={() => setActiveView('agent')} className={activeView === 'agent' ? 'active' : ''}>
                  AI Agent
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