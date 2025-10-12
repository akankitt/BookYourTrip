import { createContext, useState, useContext, useEffect } from 'react';
import { apiClient, login as apiLogin, logout as apiLogout, getMe, signup as apiSignup } from '../services/apiClient';

// 1. Create the context
const AuthContext = createContext(null);

// 2. Create the Provider component
export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  // Check for an active session when the app loads
  useEffect(() => {
    const checkForSession = async () => {
      try {
        // Attempt to refresh the token. If it succeeds, a session is active.
        // The interceptor in apiClient will handle storing the new access token.
        await apiClient.post('/api/auth/refresh');
        
        // If the refresh is successful, fetch the user's data
        const userData = await getMe();
        if (userData.role !== 'buyer') {
          await apiLogout();
          setUser(null);
          return;
        }
        setUser(userData);
      } catch (error) {
        console.log("No active session found.");
        // No need to set user to null here, it's already the default
      } finally {
        // We are done checking, so we can now show the app
        setIsLoading(false);
      }
    };
    checkForSession();
  }, []);

  const signup = async (name, email, password, role) => {
    // This function now just calls the apiClient function
    return apiSignup(name, email, password, role);
  };

  const login = async (email, password) => {
    // The login API call will handle setting the token in apiClient
    await apiLogin(email, password);
    // After login, fetch user data to populate the context
    const userData = await getMe();
    if (userData.role !== 'buyer') {
      await apiLogout();
      setUser(null);
      throw new Error("Invalid credentials for this site.");
    }
    setUser(userData);
  };

  const logout = async () => {
    // The logout API call will clear the token in apiClient
    await apiLogout();
    // Clear the user from our state
    setUser(null);
  };

  // 3. The value provided to consuming components
  const value = {
    user,
    isLoading,
    isAuthenticated: !!user, // Add a convenient boolean flag
    signup,
    login,
    logout,
  };

  return (
    <AuthContext.Provider value={value}>
      {/* Don't render children until the session check is complete */}
      {!isLoading && children}
    </AuthContext.Provider>
  );
};

// 4. Create a custom hook to easily use the context
export const useAuth = () => {
  return useContext(AuthContext);
};