import React, { useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { ThemeProvider } from '@mui/material/styles';
import { CssBaseline, GlobalStyles } from '@mui/material';
import './App.css';

// Theme
import { theme } from './styles/theme';

// Components
import { ProtectedRoute } from './components/common/ProtectedRoute';
import { Layout } from './components/layout/Layout';

// Pages
import { LoginPage } from './pages/LoginPage';
import { SignupPage } from './pages/SignupPage';
import { DashboardPage } from './pages/DashboardPage';
import { SearchPage } from './pages/SearchPage';
import { AgentPage } from './pages/AgentPage';
import { BookingsPage } from './pages/BookingsPage';
import { ProfilePage } from './pages/ProfilePage';

// Global styles to prevent MUI Drawer/Dialog scroll lock issues
const globalStyles = {
  'html, body': {
    overflow: 'auto !important',
    height: 'auto !important',
  },
  '#root': {
    minHeight: '100vh',
    display: 'flex',
    flexDirection: 'column',
  }
};

function App() {
  // Fix for MUI Drawer/Dialog scroll lock bug - force body scroll on mount
  useEffect(() => {
    // Ensure body is always scrollable
    document.body.style.overflow = 'auto';
    
    // Create mutation observer to watch for MUI's inline style changes
    const observer = new MutationObserver((mutations) => {
      mutations.forEach((mutation) => {
        if (mutation.attributeName === 'style') {
          const bodyStyle = document.body.getAttribute('style');
          if (bodyStyle && bodyStyle.includes('overflow: hidden')) {
            // Delay slightly to let MUI finish, then restore scroll
            setTimeout(() => {
              if (!document.querySelector('[role="dialog"][aria-modal="true"]') && 
                  !document.querySelector('[role="presentation"]')) {
                // No dialog or drawer is actually open, remove the lock
                document.body.style.overflow = 'auto';
              }
            }, 100);
          }
        }
      });
    });
    
    observer.observe(document.body, {
      attributes: true,
      attributeFilter: ['style']
    });
    
    return () => {
      observer.disconnect();
      document.body.style.overflow = 'auto'; // Cleanup
    };
  }, []);

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <GlobalStyles styles={globalStyles} />
      <Router>
        <div className="App">
          <Routes>
            {/* Public Routes */}
            <Route path="/login" element={<LoginPage />} />
            <Route path="/signup" element={<SignupPage />} />
            
            {/* Protected Routes with Layout */}
            <Route element={
              <ProtectedRoute>
                <Layout />
              </ProtectedRoute>
            }>
              <Route path="/" element={<DashboardPage />} />
              <Route path="/search" element={<SearchPage />} />
              <Route path="/agent" element={<AgentPage />} />
              <Route path="/bookings" element={<BookingsPage />} />
              <Route path="/profile" element={<ProfilePage />} />
            </Route>
            
            {/* Redirect any unknown routes to dashboard */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </div>
      </Router>
    </ThemeProvider>
  );
}

export default App;