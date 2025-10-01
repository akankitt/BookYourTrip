import './App.css';
import { useAuth } from './context/AuthContext';
import { Auth } from './components/auth/Auth';
import { HomePage } from './pages/HomePage';

function App() {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return <div className="App"><p className="message loading">Loading Application...</p></div>;
  }

  return (
    <div className="App">
      {user ? <HomePage /> : <Auth />}
    </div>
  );
}

export default App;