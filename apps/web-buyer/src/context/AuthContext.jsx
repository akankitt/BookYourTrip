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
        await apiClient.post('/api/auth/refresh');
        const userData = await getMe();
        if (userData.role !== 'buyer') {
          await apiLogout();
          setUser(null);
          return;
        }
        setUser(userData);
      } catch (error) {
        console.log("No active session found.");
      } finally {
        setIsLoading(false);
      }
    };
    checkForSession();
  }, []);

  const signup = async (name, email, password, role) => {
    return apiSignup(name, email, password, role);
  };

  const login = async (email, password) => {
    await apiLogin(email, password);
    const userData = await getMe();
    if (userData.role !== 'buyer') {
      await apiLogout();
      setUser(null);
      throw new Error("Invalid credentials for this site.");
    }
    setUser(userData);
  };

  const logout = async () => {
    await apiLogout();
    setUser(null);
  };

  // --- ADD THIS FUNCTION ---
  // It allows any component to manually update the user state in the context.
  const updateUser = (newUserData) => {
    setUser(newUserData);
  };

  // 3. The value provided to consuming components
  const value = {
    user,
    isLoading,
    isAuthenticated: !!user,
    signup,
    login,
    logout,
    updateUser, // <-- EXPOSE THE NEW FUNCTION
  };

  return (
    <AuthContext.Provider value={value}>
      {!isLoading && children}
    </AuthContext.Provider>
  );
};

// 4. Create a custom hook to easily use the context
export const useAuth = () => {
  return useContext(AuthContext);
};