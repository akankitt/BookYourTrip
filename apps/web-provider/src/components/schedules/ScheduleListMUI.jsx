import React from 'react';
import {
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  IconButton,
  Typography,
  Box,
  Chip,
  Tooltip,
} from '@mui/material';
import {
  Edit,
  Delete,
  Schedule as ScheduleIcon,
} from '@mui/icons-material';
import { formatDate } from '../../utils/dateHelpers';

const ScheduleListMUI = ({ schedules, onEdit, onDelete, loading = false }) => {
  if (!schedules || schedules.length === 0) {
    return (
      <Paper sx={{ p: 4, textAlign: 'center', mt: 2 }}>
        <ScheduleIcon sx={{ fontSize: 48, color: 'text.secondary', mb: 2 }} />
        <Typography variant="h6" color="text.secondary" gutterBottom>
          No schedules found
        </Typography>
        <Typography variant="body2" color="text.secondary">
          No schedules found for this train.
        </Typography>
      </Paper>
    );
  }

  const getStatusColor = (status) => {
    switch (status?.toLowerCase()) {
      case 'active':
        return 'success';
      case 'cancelled':
        return 'error';
      case 'delayed':
        return 'warning';
      case 'completed':
        return 'info';
      default:
        return 'default';
    }
  };

  return (
    <Box sx={{ mt: 3 }}>
      <Typography variant="h6" gutterBottom>
        Upcoming Schedules
      </Typography>
      
      <TableContainer component={Paper}>
        <Table>
          <TableHead>
            <TableRow sx={{ bgcolor: 'grey.50' }}>
              <TableCell><strong>Date</strong></TableCell>
              <TableCell><strong>Departure Time</strong></TableCell>
              <TableCell><strong>Status</strong></TableCell>
              <TableCell align="center"><strong>Actions</strong></TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {schedules.map((schedule) => (
              <TableRow key={schedule._id} hover>
                <TableCell>
                  <Typography variant="body2">
                    {formatDate(schedule.date || schedule.departureTime)}
                  </Typography>
                </TableCell>
                
                <TableCell>
                  <Typography variant="body2">
                    {schedule.departureTime ? 
                      new Date(schedule.departureTime).toLocaleTimeString('en-US', {
                        hour: '2-digit',
                        minute: '2-digit',
                      }) : 
                      'Not set'
                    }
                  </Typography>
                </TableCell>
                
                <TableCell>
                  <Chip
                    label={schedule.status || 'active'}
                    size="small"
                    color={getStatusColor(schedule.status)}
                    variant="outlined"
                  />
                </TableCell>
                
                <TableCell align="center">
                  <Box display="flex" gap={1} justifyContent="center">
                    <Tooltip title="Edit Schedule">
                      <IconButton
                        size="small"
                        color="primary"
                        onClick={() => onEdit(schedule)}
                      >
                        <Edit />
                      </IconButton>
                    </Tooltip>
                    
                    <Tooltip title="Delete Schedule">
                      <IconButton
                        size="small"
                        color="error"
                        onClick={() => onDelete(schedule._id)}
                      >
                        <Delete />
                      </IconButton>
                    </Tooltip>
                  </Box>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>
    </Box>
  );
};

export default ScheduleListMUI;
