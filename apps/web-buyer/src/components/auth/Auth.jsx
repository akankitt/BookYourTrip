import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext'; // Make sure the path is correct

export const Auth = () => {
  const navigate = useNavigate();
  const [authMode, setAuthMode] = useState('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState(null);
  const [successMessage, setSuccessMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  // Assuming you have a useAuth hook connected to your AuthContext
  const { signup, login } = useAuth();

  const clearForm = () => {
    setName('');
    setEmail('');
    setPassword('');
    setError(null);
  };

  const handleSignup = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);
    try {
      // The key difference: signing up the user with the 'buyer' role.
      await signup(name, email, password, 'buyer');
      setSuccessMessage('Account created successfully! Please log in.');
      setAuthMode('login');
      clearForm();
    } catch (err) {
      setError(err.response?.data?.error || 'Signup failed. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };
  
  const handleLogin = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);
    console.log('🔄 Attempting login with:', { email, password: '***' });
    
    try {
      await login(email, password);
      console.log('✅ Login successful, navigating to dashboard');
      // Navigate to dashboard after successful login
      navigate('/', { replace: true });
    } catch (err) {
      console.error('❌ Login failed:', err);
      setError(err.response?.data?.error || err.message || 'Login failed. Please check your credentials.');
    } finally {
      setIsLoading(false);
    }
  };

  if (authMode === 'login') {
    return (
      <div>
        <h1>Login</h1>
        <p>Welcome back! Please enter your details.</p>
        {successMessage && <p className="message success">{successMessage}</p>}
        <form className="form-container" onSubmit={handleLogin}>
          <div className="form-group">
            <label>Email</label>
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
          </div>
          <div className="form-group">
            <label>Password</label>
            <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
          </div>
          <button type="submit" disabled={isLoading}>{isLoading ? 'Logging in...' : 'Login'}</button>
          {error && <p className="message error">{error}</p>}
        </form>
        <div className="auth-toggle">
          <button onClick={() => { setAuthMode('signup'); clearForm(); }}>
            Don't have an account? Sign Up
          </button>
        </div>
      </div>
    );
  }

  return (
    <div>
      <h1>Create an Account</h1>
      <p>Join us to book your next journey!</p>
      <form className="form-container" onSubmit={handleSignup}>
        <div className="form-group">
          <label>Full Name</label>
          <input type="text" value={name} onChange={(e) => setName(e.target.value)} required />
        </div>
        <div className="form-group">
          <label>Email</label>
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        </div>
        <div className="form-group">
          <label>Password</label>
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
        </div>
        <button type="submit" disabled={isLoading}>{isLoading ? 'Creating account...' : 'Sign Up'}</button>
        {error && <p className="message error">{error}</p>}
      </form>
      <div className="auth-toggle">
        <button onClick={() => { setAuthMode('login'); clearForm(); }}>
          Already have an account? Login
        </button>
      </div>
    </div>
  );
};