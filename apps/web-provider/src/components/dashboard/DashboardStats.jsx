import React, { useState, useEffect } from 'react';
import { Grid, Card, CardContent, Typography, Box, Avatar } from '@mui/material';
import { Train, Schedule, AttachMoney, CalendarToday } from '@mui/icons-material';
import { getProviderRevenue } from '../../services/apiClient';

const DashboardStats = ({ trains = [], schedules = [] }) => {
  const [revenueData, setRevenueData] = useState(null);

  useEffect(() => {
    const fetchRevenue = async () => {
      try {
        const response = await getProviderRevenue();
        if (response.success) {
          setRevenueData(response.revenue);
        }
      } catch (err) {
        console.error('Failed to fetch revenue:', err);
        setRevenueData({ totalRevenue: 0, totalBookings: 0, confirmedBookings: 0 });
      }
    };
    
    fetchRevenue();
  }, []);

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(amount);
  };

  const stats = [
    {
      title: 'Total Trains',
      value: trains.length,
      icon: <Train />,
      color: 'primary',
      subtitle: trains.length === 1 ? 'train' : 'trains'
    },
    {
      title: 'Active Schedules',
      value: schedules.length,
      icon: <Schedule />,
      color: 'success',
      subtitle: schedules.length === 1 ? 'schedule' : 'schedules'
    },
    {
      title: 'This Month',
      value: schedules.filter(s => {
        const scheduleDate = new Date(s.date);
        const now = new Date();
        return scheduleDate.getMonth() === now.getMonth() && 
               scheduleDate.getFullYear() === now.getFullYear();
      }).length,
      icon: <CalendarToday />,
      color: 'info',
      subtitle: 'schedules this month'
    },
    {
      title: 'Total Revenue',
      value: revenueData ? formatCurrency(revenueData.totalRevenue) : '₹0',
      icon: <AttachMoney />,
      color: 'warning',
      subtitle: revenueData ? `${revenueData.totalBookings} bookings` : 'No bookings yet'
    }
  ];

  return (
    <Grid container spacing={3}>
      {stats.map((stat, index) => (
        <Grid item xs={12} sm={6} md={3} key={index}>
          <Card 
            sx={{ 
              height: '100%',
              transition: 'all 0.2s ease-in-out',
              '&:hover': {
                transform: 'translateY(-4px)',
                boxShadow: 4,
              }
            }}
          >
            <CardContent>
              <Box display="flex" alignItems="center" justifyContent="space-between">
                <Box sx={{ flexGrow: 1 }}>
                  <Typography color="text.secondary" gutterBottom variant="overline" sx={{ fontWeight: 600 }}>
                    {stat.title}
                  </Typography>
                  <Typography variant="h4" component="div" gutterBottom sx={{ fontWeight: 700, color: `${stat.color}.main` }}>
                    {stat.value}
                  </Typography>
                  <Typography variant="body2" color="text.secondary" sx={{ fontWeight: 500 }}>
                    {stat.subtitle}
                  </Typography>
                </Box>
                <Avatar
                  sx={{
                    bgcolor: `${stat.color}.light`,
                    color: `${stat.color}.dark`,
                    width: 56,
                    height: 56,
                  }}
                >
                  {stat.icon}
                </Avatar>
              </Box>
            </CardContent>
          </Card>
        </Grid>
      ))}
    </Grid>
  );
};

export default DashboardStats;
