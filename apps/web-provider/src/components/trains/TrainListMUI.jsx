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
  Button,
  Typography,
  Box,
  Chip,
  Tooltip,
} from '@mui/material';
import {
  Edit,
  Delete,
  Schedule as ScheduleIcon,
  Visibility,
  Train as TrainIcon,
} from '@mui/icons-material';

const TrainListMUI = ({ trains, onEdit, onDelete, onAddSchedule, onViewSchedules, loading = false }) => {
  if (!trains || trains.length === 0) {
    return (
      <Paper sx={{ p: 4, textAlign: 'center' }}>
        <TrainIcon sx={{ fontSize: 48, color: 'text.secondary', mb: 2 }} />
        <Typography variant="h6" color="text.secondary" gutterBottom>
          No trains found
        </Typography>
        <Typography variant="body2" color="text.secondary">
          Click "Add New Train" to get started with your fleet.
        </Typography>
      </Paper>
    );
  }

  return (
    <TableContainer component={Paper} sx={{ mt: 2 }}>
      <Table>
        <TableHead>
          <TableRow sx={{ bgcolor: 'grey.50' }}>
            <TableCell><strong>Train Details</strong></TableCell>
            <TableCell><strong>Route</strong></TableCell>
            <TableCell><strong>Stops</strong></TableCell>
            <TableCell align="center"><strong>Actions</strong></TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {trains.map((train) => (
            <TableRow key={train._id} hover>
              <TableCell>
                <Box>
                  <Typography variant="subtitle1" fontWeight="medium">
                    {train.name}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Train #{train.number}
                  </Typography>
                </Box>
              </TableCell>
              
              <TableCell>
                <Chip
                  label={`${train.startStationCode} → ${train.endStationCode}`}
                  variant="outlined"
                  size="small"
                  color="primary"
                />
              </TableCell>
              
              <TableCell>
                <Chip
                  label={`${train.stops?.length || 0} stops`}
                  size="small"
                  color="secondary"
                  variant="outlined"
                />
              </TableCell>
              
              <TableCell align="center">
                <Box display="flex" gap={1} justifyContent="center">
                  <Tooltip title="View Schedules">
                    <IconButton
                      size="small"
                      color="info"
                      onClick={() => onViewSchedules(train)}
                    >
                      <Visibility />
                    </IconButton>
                  </Tooltip>
                  
                  <Tooltip title="Add Schedule">
                    <IconButton
                      size="small"
                      color="secondary"
                      onClick={() => onAddSchedule(train)}
                    >
                      <ScheduleIcon />
                    </IconButton>
                  </Tooltip>
                  
                  <Tooltip title="Edit Train">
                    <IconButton
                      size="small"
                      color="primary"
                      onClick={() => onEdit(train)}
                    >
                      <Edit />
                    </IconButton>
                  </Tooltip>
                  
                  <Tooltip title="Delete Train">
                    <IconButton
                      size="small"
                      color="error"
                      onClick={() => onDelete(train._id)}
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
  );
};

export default TrainListMUI;
