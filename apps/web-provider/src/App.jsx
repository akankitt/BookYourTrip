import React, { useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { ThemeProvider, CssBaseline, GlobalStyles } from '@mui/material';
import { Toaster } from 'react-hot-toast';
import { theme } from './styles/theme';

// Components
import ProtectedRoute from './components/common/ProtectedRoute';
import Layout from './components/layout/Layout';

// Pages
import LoginPage from './pages/LoginPage';
import SignupPage from './pages/SignupPage';
import DashboardPage from './pages/DashboardPage';
import TrainsPage from './pages/TrainsPage';
import SchedulesPage from './pages/SchedulesPage';
import ProfilePage from './pages/ProfilePage';
import NotFoundPage from './pages/NotFoundPage';

// Global styles to prevent MUI Dialog scroll lock issues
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
  // Fix for MUI Dialog scroll lock bug - force body scroll on mount and after any dialog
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
              if (!document.querySelector('[role="dialog"][aria-modal="true"]')) {
                // No dialog is actually open, remove the lock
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
            {/* Public Routes - No Layout needed since forms have full design */}
            <Route path="/login" element={<LoginPage />} />
            <Route path="/signup" element={<SignupPage />} />
            
            {/* Protected Routes with Main Layout */}
            <Route path="/" element={
              <ProtectedRoute>
                <Layout>
                  <DashboardPage />
                </Layout>
              </ProtectedRoute>
            } />
            
            <Route path="/trains" element={
              <ProtectedRoute>
                <Layout>
                  <TrainsPage />
                </Layout>
              </ProtectedRoute>
            } />
            
            <Route path="/schedules" element={
              <ProtectedRoute>
                <Layout>
                  <SchedulesPage />
                </Layout>
              </ProtectedRoute>
            } />
            
            <Route path="/profile" element={
              <ProtectedRoute>
                <Layout>
                  <ProfilePage />
                </Layout>
              </ProtectedRoute>
            } />
            
            {/* 404 Route */}
            <Route path="/404" element={<NotFoundPage />} />
            <Route path="*" element={<Navigate to="/404" replace />} />
          </Routes>
          
          {/* Toast Notifications */}
          <Toaster 
            position="top-right"
            toastOptions={{
              duration: 4000,
              style: {
                background: '#363636',
                color: '#fff',
              },
              success: {
                duration: 3000,
                theme: {
                  primary: '#4caf50',
                },
              },
            }}
          />
        </div>
      </Router>
    </ThemeProvider>
  );
}

export default App;

// import './App.css';
// import { useAuth } from './context/AuthContext';
// import { Auth } from './components/Auth';
// import { Dashboard } from './components/Dashboard';

// function App() {
//   const { user, isLoading } = useAuth();

//   if (isLoading) {
//     return <div className="App"><p className="message loading">Loading Application...</p></div>;
//   }

//   return (
//     <div className="App">
//       {user ? <Dashboard /> : <Auth />}
//     </div>
//   );
// }

// export default App;