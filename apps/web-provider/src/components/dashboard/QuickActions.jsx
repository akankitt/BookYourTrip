import React from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Card,
  CardContent,
  Typography,
  Grid,
  Button,
  Box,
  Avatar,
} from '@mui/material';
import { Add, Train, Schedule } from '@mui/icons-material';

const QuickActions = ({ onCreateTrain }) => {
  const navigate = useNavigate();

  const actions = [
    {
      title: 'Add New Train',
      description: 'Register a new train to your fleet',
      icon: <Train />,
      color: 'primary',
      action: onCreateTrain,
    },
    {
      title: 'Create Schedule',
      description: 'Schedule a new train departure',
      icon: <Schedule />,
      color: 'secondary',
      action: () => navigate('/schedules'),
    },
  ];

  return (
    <Card>
      <CardContent>
        <Typography variant="h6" gutterBottom>
          Quick Actions
        </Typography>
        <Grid container spacing={2}>
          {actions.map((action, index) => (
            <Grid item xs={12} key={index}>
              <Box
                sx={{
                  p: 2,
                  border: 1,
                  borderColor: 'divider',
                  borderRadius: 2,
                  display: 'flex',
                  alignItems: 'center',
                  gap: 2,
                  cursor: 'pointer',
                  '&:hover': {
                    bgcolor: 'action.hover',
                  },
                }}
                onClick={action.action}
              >
                <Avatar
                  sx={{
                    bgcolor: `${action.color}.main`,
                    width: 40,
                    height: 40,
                  }}
                >
                  {action.icon}
                </Avatar>
                <Box sx={{ flexGrow: 1 }}>
                  <Typography variant="subtitle1" fontWeight="medium">
                    {action.title}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    {action.description}
                  </Typography>
                </Box>
                <Add color="action" />
              </Box>
            </Grid>
          ))}
        </Grid>
      </CardContent>
    </Card>
  );
};

export default QuickActions;
