import React from 'react';
import { Grid, Card, CardContent, Typography, Box, Avatar } from '@mui/material';
import { Train, Schedule, TrendingUp, CalendarToday } from '@mui/icons-material';

const DashboardStats = ({ trains = [], schedules = [] }) => {
  const stats = [
    {
      title: 'Total Trains',
      value: trains.length,
      icon: <Train />,
      color: 'primary',
      change: '+12%',
      changeText: 'from last month'
    },
    {
      title: 'Active Schedules',
      value: schedules.length,
      icon: <Schedule />,
      color: 'success',
      change: '+5%',
      changeText: 'from last week'
    },
    {
      title: 'This Month',
      value: schedules.filter(s => {
        const scheduleDate = new Date(s.departureTime);
        const now = new Date();
        return scheduleDate.getMonth() === now.getMonth() && 
               scheduleDate.getFullYear() === now.getFullYear();
      }).length,
      icon: <CalendarToday />,
      color: 'info',
      change: '+18%',
      changeText: 'from last month'
    },
    {
      title: 'Performance',
      value: '98.5%',
      icon: <TrendingUp />,
      color: 'warning',
      change: '+2.1%',
      changeText: 'improvement'
    }
  ];

  return (
    <Grid container spacing={3}>
      {stats.map((stat, index) => (
        <Grid item xs={12} sm={6} md={3} key={index}>
          <Card sx={{ height: '100%' }}>
            <CardContent>
              <Box display="flex" alignItems="center" justifyContent="space-between">
                <Box>
                  <Typography color="text.secondary" gutterBottom variant="overline">
                    {stat.title}
                  </Typography>
                  <Typography variant="h4" component="div" gutterBottom>
                    {stat.value}
                  </Typography>
                  <Box display="flex" alignItems="center" gap={1}>
                    <Typography
                      variant="body2"
                      color="success.main"
                      fontWeight="medium"
                    >
                      {stat.change}
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      {stat.changeText}
                    </Typography>
                  </Box>
                </Box>
                <Avatar
                  sx={{
                    bgcolor: `${stat.color}.main`,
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
