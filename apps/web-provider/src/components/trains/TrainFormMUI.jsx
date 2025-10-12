import React, { useState, useEffect } from 'react';
import {
  Box,
  TextField,
  Button,
  Typography,
  Grid,
  IconButton,
  Divider,
  Card,
  CardContent,
} from '@mui/material';
import { Add, Remove } from '@mui/icons-material';

const TrainFormMUI = ({ editingTrain, onSave, onClose }) => {
  const [formData, setFormData] = useState({
    name: '',
    number: '',
    startStationCode: '',
    endStationCode: '',
    stops: [
      { index: 0, code: '', departureTime: '', dayOffset: 0 }, 
      { index: 1, code: '', arrivalTime: '', dayOffset: 0 }
    ],
    coaches: [{ coachId: '', type: '', totalSeats: '' }]
  });

  useEffect(() => {
    if (editingTrain) {
      setFormData(editingTrain);
    }
  }, [editingTrain]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleStopChange = (index, e) => {
    const { name, value } = e.target;
    const newStops = [...formData.stops];
    newStops[index] = { ...newStops[index], [name]: value };
    setFormData(prev => ({ ...prev, stops: newStops }));
  };

  const handleCoachChange = (index, e) => {
    const { name, value } = e.target;
    const newCoaches = [...formData.coaches];
    newCoaches[index] = { ...newCoaches[index], [name]: value };
    setFormData(prev => ({ ...prev, coaches: newCoaches }));
  };
  
  const addStop = () => {
    setFormData(prev => ({
      ...prev,
      stops: [...prev.stops, { 
        index: prev.stops.length, 
        code: '', 
        arrivalTime: '', 
        departureTime: '',
        dayOffset: 0 
      }]
    }));
  };

  const removeStop = (index) => {
    if (formData.stops.length > 2) {
      const newStops = formData.stops.filter((_, i) => i !== index);
      setFormData(prev => ({ ...prev, stops: newStops }));
    }
  };

  const addCoach = () => {
    setFormData(prev => ({
      ...prev,
      coaches: [...prev.coaches, { coachId: '', type: '', totalSeats: '' }]
    }));
  };

  const removeCoach = (index) => {
    if (formData.coaches.length > 1) {
      const newCoaches = formData.coaches.filter((_, i) => i !== index);
      setFormData(prev => ({ ...prev, coaches: newCoaches }));
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    onSave(formData);
  };

  return (
    <Box component="form" onSubmit={handleSubmit} sx={{ p: 1 }}>
      {/* Basic Information */}
      <Typography variant="h6" gutterBottom>
        Basic Information
      </Typography>
      
      <Grid container spacing={2}>
        <Grid item xs={12} md={6}>
          <TextField
            fullWidth
            label="Train Name"
            name="name"
            value={formData.name}
            onChange={handleChange}
            placeholder="e.g., Rajdhani Express"
            required
          />
        </Grid>
        <Grid item xs={12} md={6}>
          <TextField
            fullWidth
            label="Train Number"
            name="number"
            value={formData.number}
            onChange={handleChange}
            placeholder="e.g., 12301"
            required
          />
        </Grid>
        <Grid item xs={12} md={6}>
          <TextField
            fullWidth
            label="Start Station Code"
            name="startStationCode"
            value={formData.startStationCode}
            onChange={handleChange}
            placeholder="e.g., NDLS"
            required
          />
        </Grid>
        <Grid item xs={12} md={6}>
          <TextField
            fullWidth
            label="End Station Code"
            name="endStationCode"
            value={formData.endStationCode}
            onChange={handleChange}
            placeholder="e.g., HWH"
            required
          />
        </Grid>
      </Grid>

      <Divider sx={{ my: 3 }} />

      {/* Stops Section */}
      <Box display="flex" justifyContent="space-between" alignItems="center" mb={2}>
        <Typography variant="h6">
          Stops ({formData.stops.length})
        </Typography>
        <Button
          variant="outlined"
          size="small"
          startIcon={<Add />}
          onClick={addStop}
        >
          Add Stop
        </Button>
      </Box>

      {formData.stops.map((stop, index) => (
        <Card key={index} variant="outlined" sx={{ mb: 2 }}>
          <CardContent>
            <Box display="flex" justifyContent="space-between" alignItems="center" mb={2}>
              <Typography variant="subtitle2">
                Stop {index + 1}
              </Typography>
              {formData.stops.length > 2 && (
                <IconButton 
                  size="small" 
                  color="error"
                  onClick={() => removeStop(index)}
                >
                  <Remove />
                </IconButton>
              )}
            </Box>
            
            <Grid container spacing={2}>
              <Grid item xs={12} md={3}>
                <TextField
                  fullWidth
                  label="Station Code"
                  name="code"
                  value={stop.code}
                  onChange={(e) => handleStopChange(index, e)}
                  placeholder="e.g., NDLS"
                  size="small"
                />
              </Grid>
              <Grid item xs={12} md={3}>
                <TextField
                  fullWidth
                  label="Arrival Time"
                  name="arrivalTime"
                  value={stop.arrivalTime}
                  onChange={(e) => handleStopChange(index, e)}
                  placeholder="HH:MM"
                  size="small"
                />
              </Grid>
              <Grid item xs={12} md={3}>
                <TextField
                  fullWidth
                  label="Departure Time"
                  name="departureTime"
                  value={stop.departureTime}
                  onChange={(e) => handleStopChange(index, e)}
                  placeholder="HH:MM"
                  size="small"
                />
              </Grid>
              <Grid item xs={12} md={3}>
                <TextField
                  fullWidth
                  label="Day Offset"
                  name="dayOffset"
                  type="number"
                  value={stop.dayOffset}
                  onChange={(e) => handleStopChange(index, e)}
                  placeholder="0"
                  size="small"
                />
              </Grid>
            </Grid>
          </CardContent>
        </Card>
      ))}

      <Divider sx={{ my: 3 }} />

      {/* Coaches Section */}
      <Box display="flex" justifyContent="space-between" alignItems="center" mb={2}>
        <Typography variant="h6">
          Coaches ({formData.coaches.length})
        </Typography>
        <Button
          variant="outlined"
          size="small"
          startIcon={<Add />}
          onClick={addCoach}
        >
          Add Coach
        </Button>
      </Box>

      {formData.coaches.map((coach, index) => (
        <Card key={index} variant="outlined" sx={{ mb: 2 }}>
          <CardContent>
            <Box display="flex" justifyContent="space-between" alignItems="center" mb={2}>
              <Typography variant="subtitle2">
                Coach {index + 1}
              </Typography>
              {formData.coaches.length > 1 && (
                <IconButton 
                  size="small" 
                  color="error"
                  onClick={() => removeCoach(index)}
                >
                  <Remove />
                </IconButton>
              )}
            </Box>
            
            <Grid container spacing={2}>
              <Grid item xs={12} md={4}>
                <TextField
                  fullWidth
                  label="Coach ID"
                  name="coachId"
                  value={coach.coachId}
                  onChange={(e) => handleCoachChange(index, e)}
                  placeholder="e.g., S1"
                  size="small"
                />
              </Grid>
              <Grid item xs={12} md={4}>
                <TextField
                  fullWidth
                  label="Type"
                  name="type"
                  value={coach.type}
                  onChange={(e) => handleCoachChange(index, e)}
                  placeholder="e.g., Sleeper"
                  size="small"
                />
              </Grid>
              <Grid item xs={12} md={4}>
                <TextField
                  fullWidth
                  label="Total Seats"
                  name="totalSeats"
                  type="number"
                  value={coach.totalSeats}
                  onChange={(e) => handleCoachChange(index, e)}
                  placeholder="e.g., 72"
                  size="small"
                />
              </Grid>
            </Grid>
          </CardContent>
        </Card>
      ))}

      {/* Action Buttons */}
      <Box display="flex" justifyContent="flex-end" gap={2} mt={3}>
        <Button variant="outlined" onClick={onClose}>
          Cancel
        </Button>
        <Button variant="contained" type="submit">
          {editingTrain ? 'Update Train' : 'Create Train'}
        </Button>
      </Box>
    </Box>
  );
};

export default TrainFormMUI;
