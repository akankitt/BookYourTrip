import { createContext, useState, useContext, useEffect } from 'react';
import { apiClient, login as apiLogin, logout as apiLogout, getMe, signup as apiSignup } from '../services/apiClient';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const checkForSession = async () => {
      try {
        await apiClient.post('/api/auth/refresh');
        const userData = await getMe();
        if (userData.role !== 'provider') {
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
    if (userData.role !== 'provider') {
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
  const updateUser = (newUserData) => {
    setUser(newUserData);
  };

  const value = {
    user,
    isLoading,
    signup,
    login,
    logout,
    updateUser, // <-- EXPOSE THE NEW FUNCTION
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  return useContext(AuthContext);
};