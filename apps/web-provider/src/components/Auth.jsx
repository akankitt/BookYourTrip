import { useState } from 'react';
import { useAuth } from '../context/AuthContext';

export const Auth = () => {
  const [authMode, setAuthMode] = useState('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState(null);
  const [successMessage, setSuccessMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);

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
      await signup(name, email, password, 'provider');
      setSuccessMessage('Signup successful! Please log in.');
      setAuthMode('login');
      clearForm();
    } catch (err) {
      setError(err.response?.data?.error || 'Signup failed.');
    } finally {
      setIsLoading(false);
    }
  };
  
  const handleLogin = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);
    try {
      await login(email, password);
      // The parent component will handle the view change
    } catch (err) {
      setError(err.response?.data?.error || 'Login failed.');
    } finally {
      setIsLoading(false);
    }
  };

  if (authMode === 'login') {
    return (
      <div>
        <h1>Provider Login</h1>
        {successMessage && <p className="message success">{successMessage}</p>}
        <form className="form-container" onSubmit={handleLogin}>
          {/* Login form inputs */}
          <div className="form-group">
            <label>Email</label>
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
          </div>
          <div className="form-group">
            <label>Password</label>
            <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
          </div>
          <button type="submit" disabled={isLoading}>{isLoading ? '...' : 'Login'}</button>
          {error && <p className="message error">{error}</p>}
        </form>
        <div className="auth-toggle">
          <button onClick={() => { setAuthMode('signup'); clearForm(); }}>Don't have an account? Sign Up</button>
        </div>
      </div>
    );
  }

  return (
    <div>
      <h1>Provider Signup</h1>
      <form className="form-container" onSubmit={handleSignup}>
        {/* Signup form inputs */}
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
        <button type="submit" disabled={isLoading}>{isLoading ? '...' : 'Sign Up'}</button>
        {error && <p className="message error">{error}</p>}
      </form>
      <div className="auth-toggle">
        <button onClick={() => { setAuthMode('login'); clearForm(); }}>Already have an account? Login</button>
      </div>
    </div>
  );
};