import React from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Card,
  CardContent,
  Typography,
  List,
  ListItem,
  ListItemText,
  ListItemSecondaryAction,
  IconButton,
  Box,
  Chip,
  Button,
} from '@mui/material';
import { ChevronRight, Train, Schedule } from '@mui/icons-material';

const RecentActivity = ({ trains = [], schedules = [] }) => {
  const navigate = useNavigate();

  // Get recent trains (last 3)
  const recentTrains = trains.slice(-3);
  
  // Get recent schedules (last 3)
  const recentSchedules = schedules.slice(-3);

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  return (
    <Card>
      <CardContent>
        <Box display="flex" justifyContent="space-between" alignItems="center" mb={2}>
          <Typography variant="h6">
            Recent Activity
          </Typography>
          <Button
            size="small"
            onClick={() => navigate('/trains')}
          >
            View All
          </Button>
        </Box>

        {/* Recent Trains */}
        {recentTrains.length > 0 && (
          <>
            <Typography variant="subtitle2" color="text.secondary" gutterBottom>
              Recently Added Trains
            </Typography>
            <List dense>
              {recentTrains.map((train) => (
                <ListItem key={train._id} sx={{ px: 0 }}>
                  <Train sx={{ mr: 2, color: 'primary.main' }} />
                  <ListItemText
                    primary={`${train.name} (#${train.number})`}
                    secondary={`${train.startStationCode} → ${train.endStationCode}`}
                  />
                  <ListItemSecondaryAction>
                    <Chip
                      label="Active"
                      size="small"
                      color="success"
                      variant="outlined"
                    />
                  </ListItemSecondaryAction>
                </ListItem>
              ))}
            </List>
          </>
        )}

        {/* Recent Schedules */}
        {recentSchedules.length > 0 && (
          <>
            <Typography variant="subtitle2" color="text.secondary" gutterBottom sx={{ mt: 2 }}>
              Recent Schedules
            </Typography>
            <List dense>
              {recentSchedules.map((schedule) => (
                <ListItem key={schedule._id} sx={{ px: 0 }}>
                  <Schedule sx={{ mr: 2, color: 'secondary.main' }} />
                  <ListItemText
                    primary={`Train ${schedule.trainId}`}
                    secondary={formatDate(schedule.departureTime)}
                  />
                  <ListItemSecondaryAction>
                    <IconButton size="small" onClick={() => navigate('/schedules')}>
                      <ChevronRight />
                    </IconButton>
                  </ListItemSecondaryAction>
                </ListItem>
              ))}
            </List>
          </>
        )}

        {trains.length === 0 && schedules.length === 0 && (
          <Box textAlign="center" py={4}>
            <Typography variant="body2" color="text.secondary">
              No recent activity. Start by adding trains and schedules.
            </Typography>
          </Box>
        )}
      </CardContent>
    </Card>
  );
};

export default RecentActivity;
