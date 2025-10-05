import React, { useState, useEffect } from 'react';
import { Grid, Box } from '@mui/material';
import { useAuth } from '../context/AuthContext';
import { getProviderTrains, getSchedulesForTrain } from '../services/apiClient';
import PageHeader from '../components/common/PageHeader';
import DashboardStats from '../components/dashboard/DashboardStats';
import QuickActions from '../components/dashboard/QuickActions';
import RecentActivity from '../components/dashboard/RecentActivity';
import LoadingSpinner from '../components/common/LoadingSpinner';
import toast from 'react-hot-toast';

const DashboardPage = () => {
  const { user } = useAuth();
  const [trains, setTrains] = useState([]);
  const [schedules, setSchedules] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setIsLoading(true);
      
      // Fetch trains
      const trainsData = await getProviderTrains();
      setTrains(trainsData);

      // Fetch schedules for all trains
      const allSchedules = [];
      for (const train of trainsData) {
        try {
          const trainSchedules = await getSchedulesForTrain(train._id);
          allSchedules.push(...trainSchedules);
        } catch (error) {
          // Continue if individual train schedule fetch fails
          console.warn(`Failed to fetch schedules for train ${train._id}`);
        }
      }
      setSchedules(allSchedules);
      
    } catch (error) {
      console.error('Failed to fetch dashboard data:', error);
      toast.error('Failed to load dashboard data');
    } finally {
      setIsLoading(false);
    }
  };

  if (isLoading) {
    return <LoadingSpinner message="Loading dashboard..." />;
  }

  return (
    <Box>
      <PageHeader
        title={`Welcome back, ${user?.name || 'Provider'}!`}
        subtitle="Manage your trains and schedules from your dashboard"
      />

      <Grid container spacing={3}>
        {/* Stats Overview */}
        <Grid item xs={12}>
          <DashboardStats trains={trains} schedules={schedules} />
        </Grid>

        {/* Quick Actions & Recent Activity */}
        <Grid item xs={12} md={4}>
          <QuickActions />
        </Grid>
        
        <Grid item xs={12} md={8}>
          <RecentActivity trains={trains} schedules={schedules} />
        </Grid>
      </Grid>
    </Box>
  );
};

export default DashboardPage;
