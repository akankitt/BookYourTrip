import './App.css';
import { useAuth } from './context/AuthContext';
import { Auth } from './components/auth/Auth';
import { HomePage } from './pages/HomePage';

function App() {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="loading-container">
        <p>Loading Application...</p>
      </div>
    );
  }

  return (
    <>
      {user ? (
        <HomePage />
      ) : (
        <div className="auth-container">
          <Auth />
        </div>
      )}
    </>
  );
}

export default App;