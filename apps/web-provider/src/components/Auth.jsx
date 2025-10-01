import { useState } from 'react';
import { useAuth } from '../context/AuthContext';

export const Auth = () => {
  const [authMode, setAuthMode] = useState('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  
  // --- STATE CHANGE: Error is now an object ---
  const [errors, setErrors] = useState({}); 
  const [successMessage, setSuccessMessage] = useState('');
  const [generalError, setGeneralError] = useState(''); // For non-field errors
  const [isLoading, setIsLoading] = useState(false);

  const { signup, login } = useAuth();

  const clearForm = () => {
    setName('');
    setEmail('');
    setPassword('');
    setErrors({});
    setGeneralError('');
  };

  const handleSignup = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    setErrors({});
    setGeneralError('');
    try {
      await signup(name, email, password, 'provider');
      setSuccessMessage('Signup successful! Please log in.');
      setAuthMode('login');
      clearForm();
    } catch (err) {
      // The apiClient now sends us a structured error object
      if (err.isValidationError) {
        setErrors(err.errors);
      } else {
        setGeneralError(err.response?.data?.error || 'Signup failed.');
      }
    } finally {
      setIsLoading(false);
    }
  };
  
  const handleLogin = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    setErrors({});
    setGeneralError('');
    try {
      await login(email, password);
    } catch (err) {
      if (err.isValidationError) {
        setErrors(err.errors);
      } else {
        setGeneralError(err.response?.data?.error || 'Login failed.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  // --- JSX with inline error rendering ---
  if (authMode === 'login') {
    return (
      <div>
        <h1>Provider Login</h1>
        {successMessage && <p className="message success">{successMessage}</p>}
        <form className="form-container" onSubmit={handleLogin}>
          <div className="form-group">
            <label>Email</label>
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
            {errors.email && <p className="field-error">{errors.email}</p>}
          </div>
          <div className="form-group">
            <label>Password</label>
            <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
            {errors.password && <p className="field-error">{errors.password}</p>}
          </div>
          <button type="submit" disabled={isLoading}>{isLoading ? '...' : 'Login'}</button>
          {generalError && <p className="message error">{generalError}</p>}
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
        <div className="form-group">
          <label>Full Name</label>
          <input type="text" value={name} onChange={(e) => setName(e.target.value)} required />
          {errors.name && <p className="field-error">{errors.name}</p>}
        </div>
        <div className="form-group">
          <label>Email</label>
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
          {errors.email && <p className="field-error">{errors.email}</p>}
        </div>
        <div className="form-group">
          <label>Password</label>
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
          {errors.password && <p className="field-error">{errors.password}</p>}
        </div>
        <button type="submit" disabled={isLoading}>{isLoading ? '...' : 'Sign Up'}</button>
        {generalError && <p className="message error">{generalError}</p>}
      </form>
      <div className="auth-toggle">
        <button onClick={() => { setAuthMode('login'); clearForm(); }}>Already have an account? Login</button>
      </div>
    </div>
  );
};