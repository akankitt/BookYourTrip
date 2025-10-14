import React from 'react';
import { Grid, Card, CardContent, Typography, Box, Avatar } from '@mui/material';
import { Train, Schedule, CalendarToday } from '@mui/icons-material';

const DashboardStats = ({ trains = [], schedules = [] }) => {
  // Debug logging to help verify data
  console.log('DashboardStats received:', { 
    trainsCount: trains.length, 
    schedulesCount: schedules.length,
    schedules: schedules.map(s => ({ id: s._id, date: s.date, status: s.status }))
  });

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
    }
  ];

  return (
    <Grid container spacing={3}>
      {stats.map((stat, index) => (
        <Grid item xs={12} sm={6} md={4} key={index}>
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
