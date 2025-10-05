import React from 'react';
import { Box, Typography } from '@mui/material';
import { useAuth } from '../context/AuthContext';
import PageHeader from '../components/common/PageHeader';

const ProfilePage = () => {
  const { user } = useAuth();

  return (
    <Box>
      <PageHeader
        title="Profile"
        subtitle="Manage your account settings"
      />
      
      <Typography variant="body1">
        Welcome, {user?.name}! Profile management will be implemented here.
      </Typography>
    </Box>
  );
};

export default ProfilePage;
