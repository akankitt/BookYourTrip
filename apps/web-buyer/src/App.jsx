import './App.css';
import { useAuth } from './context/AuthContext';
import { Auth } from './components/auth/Auth';

function App() {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return <div className="App"><p className="message loading">Loading Application...</p></div>;
  }

  return (
    <div className="App">
      {user ? <p>Yohooooo</p> : <Auth />}
    </div>
  );
}

export default App;