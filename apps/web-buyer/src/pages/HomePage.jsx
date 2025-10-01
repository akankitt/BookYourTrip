import { useAuth } from '../context/AuthContext';

export const HomePage = () => {
  const { user, logout } = useAuth();

  return (
    <div>
      <div className="dashboard-header">
        <h2>Buyer Dashboard</h2>
        <div>
          <span>Welcome, <strong>{user?.name || 'Guest'}</strong></span>
          <button className="logout-button" onClick={logout}>Logout</button>
        </div>
      </div>
      <hr />
      <div className="main-content">
        <p>Welcome! Use the navigation to search for trains and manage your bookings.</p>
      </div>
    </div>
  );
};