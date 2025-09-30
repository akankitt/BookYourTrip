import './App.css';
import { useAuth } from './context/AuthContext';
import { Auth } from './components/Auth';
import { Dashboard } from './components/Dashboard';

function App() {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return <div className="App"><p className="message loading">Loading Application...</p></div>;
  }

  return (
    <div className="App">
      {user ? <Dashboard /> : <Auth />}
    </div>
  );
}

export default App;