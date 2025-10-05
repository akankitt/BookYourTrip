import React from 'react';
import { Box, AppBar, Toolbar, Container } from '@mui/material';
import Logo from '../common/Logo';

const AuthLayout = ({ children }) => {
  return (
    <Box sx={{ minHeight: '100vh', bgcolor: 'background.default' }}>
      {/* Simple header with just logo */}
      <AppBar position="static" elevation={0}>
        <Container maxWidth="lg">
          <Toolbar sx={{ py: 1 }}>
            <Logo variant="withText" size="medium" color="primary" />
            
            {/* Spacer to push content to right if needed */}
            <Box sx={{ flexGrow: 1 }} />
            
            {/* Optional: Add some additional text or links */}
            {/* <Typography variant="body2" color="text.secondary">
              For Providers
            </Typography> */}
          </Toolbar>
        </Container>
      </AppBar>

      {/* Main content area */}
      <Box component="main">
        {children}
      </Box>

      {/* Optional footer for auth pages */}
      <Box 
        component="footer" 
        sx={{ 
          mt: 'auto',
          py: 2,
          textAlign: 'center',
          color: 'text.secondary',
          fontSize: '0.875rem'
        }}
      >
        © 2025 BookYourTrip. All rights reserved.
      </Box>
    </Box>
  );
};

export default AuthLayout;
