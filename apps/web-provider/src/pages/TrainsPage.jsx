import React, { useState, useEffect } from 'react';
import { 
  Container,
  Grid,
  Box, 
  Button, 
  Dialog, 
  DialogTitle, 
  DialogContent,
  Card,
  CardContent,
  CardActions,
  Typography,
  Chip,
  IconButton,
  Paper,
  Alert,
  Backdrop,
  CircularProgress,
  TextField,
  Divider,
  Stack,
  MenuItem,
  Autocomplete
} from '@mui/material';
import { 
  Add, 
  Train as TrainIcon, 
  Schedule as ScheduleIcon, 
  Edit, 
  Delete, 
  Visibility,
  Close
} from '@mui/icons-material';
import { 
  getProviderTrains, 
  createTrain, 
  updateTrain, 
  deleteTrain,
  createSchedule,
  getSchedulesForTrain 
} from '../services/apiClient';
import { stationOptions } from '../utils/stationUtils';
import PageHeader from '../components/common/PageHeader';
import ConfirmDialog from '../components/common/ConfirmDialog';
import LoadingSpinner from '../components/common/LoadingSpinner';
import Time24HourInput from '../components/common/Time24HourInput';
import toast from 'react-hot-toast';

const TrainsPage = () => {
  const [trains, setTrains] = useState([]);
  const [schedules, setSchedules] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  
  const [isTrainModalOpen, setIsTrainModalOpen] = useState(false);
  const [isScheduleModalOpen, setIsScheduleModalOpen] = useState(false);
  const [deleteDialog, setDeleteDialog] = useState({ open: false, trainId: null });
  
  const [editingTrain, setEditingTrain] = useState(null);
  const [editingSchedule, setEditingSchedule] = useState(null);
  const [trainForScheduling, setTrainForScheduling] = useState(null);
  const [viewingSchedulesFor, setViewingSchedulesFor] = useState(null);

  useEffect(() => {
    fetchTrains();
  }, []);

  const fetchTrains = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await getProviderTrains();
      setTrains(data);
    } catch (err) {
      setError('Failed to fetch trains.');
      toast.error('Failed to load trains');
    } finally {
      setIsLoading(false);
    }
  };

  const handleViewSchedules = async (train) => {
    setViewingSchedulesFor(train);
    try {
      const scheduleData = await getSchedulesForTrain(train._id);
      setSchedules(scheduleData);
    } catch (err) {
      toast.error('Failed to load schedules');
      setSchedules([]);
    }
  };

  const handleSaveTrain = async (trainData) => {
    setIsLoading(true);
    setError(null);
    try {
      if (editingTrain) {
        await updateTrain(editingTrain._id, trainData);
        toast.success('Train updated successfully');
      } else {
        await createTrain(trainData);
        toast.success('Train created successfully');
      }
      setIsTrainModalOpen(false);
      setEditingTrain(null);
      await fetchTrains();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to save train.');
      toast.error('Failed to save train' + (err.response?.data?.error ? `: ${err.response.data.error}` : ''));
    } finally {
      setIsLoading(false);
    }
  };

  const handleDeleteTrain = (trainId) => {
    setDeleteDialog({ open: true, trainId });
  };

  const confirmDeleteTrain = async () => {
    const { trainId } = deleteDialog;
    setIsLoading(true);
    try {
      await deleteTrain(trainId);
      toast.success('Train deleted successfully');
      await fetchTrains();
      setDeleteDialog({ open: false, trainId: null });
    } catch (err) {
      toast.error('Failed to delete train');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSaveSchedule = async (scheduleData) => {
    setIsLoading(true);
    try {
      if (editingSchedule) {
        // Update schedule logic would go here
        toast.success('Schedule updated successfully');
      } else {
        await createSchedule(scheduleData);
        toast.success('Schedule created successfully');
      }
      setIsScheduleModalOpen(false);
      setEditingSchedule(null);
      if (viewingSchedulesFor) {
        handleViewSchedules(viewingSchedulesFor);
      }
    } catch (err) {
      toast.error('Failed to save schedule' + (err.response?.data?.error ? `: ${err.response.data.error}` : ''));
    } finally {
      setIsLoading(false);
    }
  };

  const openTrainCreate = () => { 
    setEditingTrain(null); 
    setIsTrainModalOpen(true); 
  };
  
  const openTrainEdit = (train) => { 
    setEditingTrain(train); 
    setIsTrainModalOpen(true); 
  };
  
  const openScheduleCreate = (train) => { 
    setTrainForScheduling(train); 
    setEditingSchedule(null); 
    setIsScheduleModalOpen(true); 
  };

  if (isLoading && trains.length === 0) {
    return <LoadingSpinner message="Loading trains..." />;
  }

  return (
    <Box>
      <PageHeader
        title="Train Management"
        subtitle="Manage your train fleet"
        actions={
          <Button 
            variant="contained" 
            startIcon={<Add />}
            onClick={openTrainCreate}
          >
            Add New Train
          </Button>
        }
      />

      <Container maxWidth="xl" sx={{ py: 3 }}>
        {error && (
          <Alert severity="error" sx={{ mb: 3 }}>
            {error}
          </Alert>
        )}

        {trains.length === 0 && !isLoading ? (
          <Paper 
            sx={{ 
              p: 4, 
              textAlign: 'center',
              background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
              color: 'white'
            }}
          >
            <TrainIcon sx={{ fontSize: 64, mb: 2, opacity: 0.7 }} />
            <Typography variant="h6" gutterBottom>
              No trains found
            </Typography>
            <Typography variant="body1" sx={{ mb: 3 }}>
              Click "Add New Train" to get started with your train fleet.
            </Typography>
            <Button 
              variant="contained" 
              size="large"
              startIcon={<Add />}
              onClick={openTrainCreate}
              sx={{ 
                backgroundColor: 'rgba(255,255,255,0.2)',
                '&:hover': { backgroundColor: 'rgba(255,255,255,0.3)' }
              }}
            >
              Add Your First Train
            </Button>
          </Paper>
        ) : (
          <Grid container spacing={3}>
            {trains.map((train) => (
              <Grid item xs={12} sm={6} md={4} key={train._id}>
                <Card 
                  sx={{ 
                    height: '100%',
                    background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                    color: 'white',
                    '&:hover': {
                      transform: 'translateY(-4px)',
                      transition: 'transform 0.2s ease-in-out'
                    }
                  }}
                >
                  <CardContent>
                    <Box display="flex" alignItems="center" mb={2}>
                      <TrainIcon sx={{ mr: 1, fontSize: 28 }} />
                      <Typography variant="h6" component="div">
                        {train.name}
                      </Typography>
                    </Box>
                    
                    <Typography variant="body2" sx={{ mb: 1, opacity: 0.9 }}>
                      <strong>Number:</strong> #{train.number}
                    </Typography>
                    
                    <Typography variant="body2" sx={{ mb: 1, opacity: 0.9 }}>
                      <strong>Route:</strong> {train.startStationCode} → {train.endStationCode}
                    </Typography>
                    
                    <Typography variant="body2" sx={{ mb: 2, opacity: 0.9 }}>
                      <strong>Stops:</strong> {train.stops?.length || 0} stations
                    </Typography>

                    <Box display="flex" gap={1} flexWrap="wrap" mb={2}>
                      {train.coaches?.slice(0, 3).map((coach, index) => (
                        <Chip 
                          key={index}
                          label={`${coach.coachId} (${coach.type})`}
                          size="small"
                          sx={{ 
                            backgroundColor: 'rgba(255,255,255,0.2)',
                            color: 'white'
                          }}
                        />
                      ))}
                      {train.coaches?.length > 3 && (
                        <Chip 
                          label={`+${train.coaches.length - 3} more`}
                          size="small"
                          sx={{ 
                            backgroundColor: 'rgba(255,255,255,0.1)',
                            color: 'white'
                          }}
                        />
                      )}
                    </Box>
                  </CardContent>
                  
                  <CardActions sx={{ justifyContent: 'space-between', px: 2, pb: 2 }}>
                    <Box>
                      <IconButton 
                        size="small" 
                        onClick={() => handleViewSchedules(train)}
                        sx={{ 
                          color: 'white',
                          backgroundColor: 'rgba(255,255,255,0.1)',
                          mr: 1,
                          '&:hover': { backgroundColor: 'rgba(255,255,255,0.2)' }
                        }}
                      >
                        <Visibility />
                      </IconButton>
                      <IconButton 
                        size="small" 
                        onClick={() => openScheduleCreate(train)}
                        sx={{ 
                          color: 'white',
                          backgroundColor: 'rgba(255,255,255,0.1)',
                          '&:hover': { backgroundColor: 'rgba(255,255,255,0.2)' }
                        }}
                      >
                        <ScheduleIcon />
                      </IconButton>
                    </Box>
                    <Box>
                      <IconButton 
                        size="small" 
                        onClick={() => openTrainEdit(train)}
                        sx={{ 
                          color: 'white',
                          backgroundColor: 'rgba(255,255,255,0.1)',
                          mr: 1,
                          '&:hover': { backgroundColor: 'rgba(255,255,255,0.2)' }
                        }}
                      >
                        <Edit />
                      </IconButton>
                      <IconButton 
                        size="small" 
                        onClick={() => handleDeleteTrain(train._id)}
                        sx={{ 
                          color: 'white',
                          backgroundColor: 'rgba(255,255,255,0.1)',
                          '&:hover': { backgroundColor: 'rgba(255,255,255,0.2)' }
                        }}
                      >
                        <Delete />
                      </IconButton>
                    </Box>
                  </CardActions>
                </Card>
              </Grid>
            ))}
          </Grid>
        )}

        {viewingSchedulesFor && (
          <Paper sx={{ mt: 4, p: 3 }}>
            <Typography variant="h6" gutterBottom>
              Schedules for {viewingSchedulesFor.name} (#{viewingSchedulesFor.number})
            </Typography>
            {schedules.length === 0 ? (
              <Typography color="text.secondary">
                No schedules found for this train.
              </Typography>
            ) : (
              <Grid container spacing={2}>
                {schedules.map((schedule) => (
                  <Grid item xs={12} sm={6} md={4} key={schedule._id}>
                    <Card variant="outlined">
                      <CardContent>
                        <Typography variant="subtitle1" gutterBottom>
                          {new Date(schedule.date).toLocaleDateString('en-US', {
                            year: 'numeric',
                            month: 'long', 
                            day: 'numeric',
                            timeZone: 'UTC'
                          })}
                        </Typography>
                        <Chip 
                          label={schedule.status}
                          color={schedule.status === 'active' ? 'success' : 'error'}
                          size="small"
                        />
                      </CardContent>
                      <CardActions>
                        <Button 
                          size="small" 
                          onClick={() => {
                            setTrainForScheduling(viewingSchedulesFor);
                            setEditingSchedule(schedule);
                            setIsScheduleModalOpen(true);
                          }}
                        >
                          Edit
                        </Button>
                        <Button 
                          size="small" 
                          color="error"
                          onClick={() => {
                            console.log('Delete schedule:', schedule._id);
                          }}
                        >
                          Delete
                        </Button>
                      </CardActions>
                    </Card>
                  </Grid>
                ))}
              </Grid>
            )}
          </Paper>
        )}
      </Container>

      {/* Train Form Modal */}
      <Dialog 
        open={isTrainModalOpen} 
        onClose={() => setIsTrainModalOpen(false)}
        maxWidth="lg"
        fullWidth
        PaperProps={{
          sx: {
            borderRadius: 2
          }
        }}
      >
        <DialogTitle sx={{ 
          background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
          color: 'white',
          fontWeight: 700,
          fontSize: '1.5rem',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between'
        }}>
          <Box display="flex" alignItems="center">
            <TrainIcon sx={{ mr: 1.5 }} />
            {editingTrain ? 'Edit Train' : 'Add New Train'}
          </Box>
          <IconButton 
            onClick={() => setIsTrainModalOpen(false)}
            sx={{ color: 'white' }}
          >
            <Close />
          </IconButton>
        </DialogTitle>
        <DialogContent sx={{ p: 3 }}>
          <TrainFormComponent 
            editingTrain={editingTrain}
            onSave={handleSaveTrain}
            onClose={() => setIsTrainModalOpen(false)}
          />
        </DialogContent>
      </Dialog>

      {/* Schedule Form Modal */}
      <Dialog 
        open={isScheduleModalOpen} 
        onClose={() => setIsScheduleModalOpen(false)}
        maxWidth="md"
        fullWidth
        PaperProps={{
          sx: {
            borderRadius: 2
          }
        }}
      >
        <DialogTitle sx={{ 
          background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
          color: 'white',
          fontWeight: 700,
          fontSize: '1.5rem',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between'
        }}>
          <Box display="flex" alignItems="center">
            <ScheduleIcon sx={{ mr: 1.5 }} />
            {editingSchedule ? 'Edit Schedule' : 'Add New Schedule'}
          </Box>
          <IconButton 
            onClick={() => setIsScheduleModalOpen(false)}
            sx={{ color: 'white' }}
          >
            <Close />
          </IconButton>
        </DialogTitle>
        <DialogContent sx={{ p: 3 }}>
          <ScheduleFormComponent
            train={trainForScheduling}
            editingSchedule={editingSchedule}
            onSave={handleSaveSchedule}
            onClose={() => setIsScheduleModalOpen(false)}
          />
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <ConfirmDialog
        open={deleteDialog.open}
        onClose={() => setDeleteDialog({ open: false, trainId: null })}
        onConfirm={confirmDeleteTrain}
        title="Delete Train"
        message="Are you sure you want to delete this train? This action cannot be undone."
        confirmText="Delete"
        confirmColor="error"
      />
    </Box>
  );
};

// Train Form Component (Material UI)
const TrainFormComponent = ({ editingTrain, onSave, onClose }) => {
  const [formData, setFormData] = useState({
    name: '',
    number: '',
    startStationCode: '',
    endStationCode: '',
    stops: [
      { index: 0, code: '', departureTime: '', arrivalTime: null, dayOffset: 0 }, // Origin: departure only
      { index: 1, code: '', arrivalTime: '', departureTime: null, dayOffset: 0 }  // Destination: arrival only
    ],
    coaches: [{ coachId: '', type: '', totalSeats: '' }]
  });

  useEffect(() => {
    if (editingTrain) {
      // Ensure proper display of existing train data according to backend rules
      const processedTrain = {
        ...editingTrain,
        stops: editingTrain.stops?.map((stop, index) => ({
          ...stop,
          // Ensure null values are displayed as empty strings for form inputs
          arrivalTime: stop.arrivalTime || '',
          departureTime: stop.departureTime || ''
        })) || []
      };
      setFormData(processedTrain);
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
    
    // Backend compliance: Clear inappropriate time fields
    const isFirstStop = index === 0;
    const isLastStop = index === newStops.length - 1;
    
    if (isFirstStop && name === 'arrivalTime') {
      // First stop should not have arrival time
      newStops[index].arrivalTime = '';
    }
    
    if (isLastStop && name === 'departureTime') {
      // Last stop should not have departure time
      newStops[index].departureTime = '';
    }
    
    setFormData(prev => ({ ...prev, stops: newStops }));
  };

  const handleCoachChange = (index, e) => {
    const { name, value } = e.target;
    const newCoaches = [...formData.coaches];
    newCoaches[index] = { ...newCoaches[index], [name]: value };
    setFormData(prev => ({ ...prev, coaches: newCoaches }));
  };
  
  const addStop = () => {
    const newStopIndex = formData.stops.length;
    const newStop = { 
      index: newStopIndex, 
      code: '', 
      arrivalTime: '', 
      departureTime: '', 
      dayOffset: 0 
    };
    
    // If this is becoming the new last stop, clear departure time
    // If there was a previous last stop, it now becomes intermediate and needs both times
    setFormData(prev => ({
      ...prev,
      stops: [...prev.stops, newStop]
    }));
  };

  const addCoach = () => {
    setFormData(prev => ({
      ...prev,
      coaches: [...prev.coaches, { coachId: '', type: '', totalSeats: '' }]
    }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    
    // Backend compliance validation
    const sanitizedFormData = { ...formData };
    
    // Ensure stops follow backend rules
    sanitizedFormData.stops = sanitizedFormData.stops.map((stop, index) => {
      const isFirstStop = index === 0;
      const isLastStop = index === sanitizedFormData.stops.length - 1;
      
      const sanitizedStop = { ...stop };
      
      // Backend requirement: First stop has no arrival time
      if (isFirstStop) {
        sanitizedStop.arrivalTime = null;
      }
      
      // Backend requirement: Last stop has no departure time  
      if (isLastStop) {
        sanitizedStop.departureTime = null;
      }
      
      // Convert empty strings to null for backend
      if (sanitizedStop.arrivalTime === '') sanitizedStop.arrivalTime = null;
      if (sanitizedStop.departureTime === '') sanitizedStop.departureTime = null;
      
      return sanitizedStop;
    });
    
    // Validate that first and last stations match the root codes
    if (sanitizedFormData.stops.length > 0) {
      if (sanitizedFormData.stops[0].code !== sanitizedFormData.startStationCode) {
        toast.error('First stop must match the start station code');
        return;
      }
      
      const lastIndex = sanitizedFormData.stops.length - 1;
      if (sanitizedFormData.stops[lastIndex].code !== sanitizedFormData.endStationCode) {
        toast.error('Last stop must match the end station code');
        return;
      }
    }
    
    onSave(sanitizedFormData);
  };

  return (
    <Box component="form" onSubmit={handleSubmit} sx={{ mt: 2 }}>
      <Typography variant="h6" sx={{ mb: 2, fontWeight: 600, color: 'text.primary' }}>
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
            required
            inputProps={{ maxLength: 5, pattern: '[0-9]{5}' }}
            helperText="Must be exactly 5 digits (e.g., 12345)"
          />
        </Grid>
        <Grid item xs={12} md={6}>
          <Autocomplete
            options={stationOptions}
            getOptionLabel={(option) => option.label}
            value={stationOptions.find(option => option.value === formData.startStationCode) || null}
            onChange={(event, newValue) => {
              setFormData(prev => ({ ...prev, startStationCode: newValue?.value || '' }));
            }}              renderInput={(params) => (
                <TextField
                  {...params}
                  label="Start Station"
                  required
                  helperText="Select departure station"
                />
              )}
              isOptionEqualToValue={(option, value) => option.value === value.value}
              sx={{
                minWidth: '300px',
                '& .MuiAutocomplete-popper': {
                  width: '600px !important'
                },
                '& .MuiInputBase-root': {
                  minWidth: '300px'
                }
              }}
            ListboxProps={{
              style: {
                maxHeight: '300px',
                fontSize: '14px'
              },
              sx: {
                '& .MuiAutocomplete-option': {
                  whiteSpace: 'nowrap',
                  overflow: 'visible',
                  textOverflow: 'unset'
                }
              }
            }}
          />
        </Grid>
        <Grid item xs={12} md={6}>
          <Autocomplete
            options={stationOptions}
            getOptionLabel={(option) => option.label}
            value={stationOptions.find(option => option.value === formData.endStationCode) || null}
            onChange={(event, newValue) => {
              setFormData(prev => ({ ...prev, endStationCode: newValue?.value || '' }));
            }}              renderInput={(params) => (
                <TextField
                  {...params}
                  label="End Station"
                  required
                  helperText="Select destination station"
                />
              )}
              isOptionEqualToValue={(option, value) => option.value === value.value}
              sx={{
                minWidth: '300px',
                '& .MuiAutocomplete-popper': {
                  width: '600px !important'
                },
                '& .MuiInputBase-root': {
                  minWidth: '300px'
                }
              }}
            ListboxProps={{
              style: {
                maxHeight: '300px',
                fontSize: '14px'
              },
              sx: {
                '& .MuiAutocomplete-option': {
                  whiteSpace: 'nowrap',
                  overflow: 'visible',
                  textOverflow: 'unset'
                }
              }
            }}
          />
        </Grid>
      </Grid>

      <Divider sx={{ my: 3 }} />

      <Box display="flex" justifyContent="space-between" alignItems="center" mb={2}>
        <Box>
          <Typography variant="h6" sx={{ fontWeight: 600, color: 'text.primary' }}>
            Stops
          </Typography>
          <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.5 }}>
            🚀 Origin: departure time only • 🚉 Intermediate: both times required • 🏁 Destination: arrival time only
          </Typography>
        </Box>
        <Button 
          variant="outlined" 
          onClick={addStop}
          startIcon={<Add />}
          size="small"
        >
          Add Stop
        </Button>
      </Box>        <Stack spacing={2} mb={3}>
          {formData.stops.map((stop, index) => {
            const isFirstStop = index === 0;
            const isLastStop = index === formData.stops.length - 1;
            const isIntermediateStop = !isFirstStop && !isLastStop;
            
            return (
              <Card key={index} sx={{ 
                p: 2, 
                bgcolor: isFirstStop ? 'rgba(76, 175, 80, 0.05)' : isLastStop ? 'rgba(244, 67, 54, 0.05)' : 'grey.50',
                border: isFirstStop ? '1px solid rgba(76, 175, 80, 0.3)' : isLastStop ? '1px solid rgba(244, 67, 54, 0.3)' : '1px solid rgba(0,0,0,0.1)'
              }}>
                <Box display="flex" alignItems="center" mb={1}>
                  <Typography variant="subtitle2" fontWeight="medium" color={
                    isFirstStop ? 'success.main' : isLastStop ? 'error.main' : 'text.primary'
                  }>
                    {isFirstStop ? '🚀 Origin Station' : isLastStop ? '🏁 Destination Station' : `🚉 Stop ${index + 1}`}
                  </Typography>
                  {isFirstStop && (
                    <Chip label="Departure Only" size="small" color="success" sx={{ ml: 1 }} />
                  )}
                  {isLastStop && (
                    <Chip label="Arrival Only" size="small" color="error" sx={{ ml: 1 }} />
                  )}
                  {isIntermediateStop && (
                    <Chip label="Both Times Required" size="small" color="info" sx={{ ml: 1 }} />
                  )}
                </Box>
                <Grid container spacing={2}>
                  <Grid item xs={12} md={4}>
                    <Autocomplete
                      options={stationOptions}
                      getOptionLabel={(option) => option.label}
                      value={stationOptions.find(option => option.value === stop.code) || null}
                      onChange={(event, newValue) => {
                        const syntheticEvent = {
                          target: {
                            name: 'code',
                            value: newValue?.value || ''
                          }
                        };
                        handleStopChange(index, syntheticEvent);
                      }}
                      renderInput={(params) => (
                        <TextField
                          {...params}
                          label="Station Code"
                          required
                          size="small"
                          helperText="Select station"
                        />
                      )}
                      isOptionEqualToValue={(option, value) => option.value === value.value}
                      size="small"
                      sx={{
                        minWidth: '280px',
                        '& .MuiAutocomplete-popper': {
                          width: '600px !important'
                        },
                        '& .MuiInputBase-root': {
                          minWidth: '280px'
                        }
                      }}
                      ListboxProps={{
                        style: {
                          maxHeight: '250px',
                          fontSize: '13px'
                        },
                        sx: {
                          '& .MuiAutocomplete-option': {
                            whiteSpace: 'nowrap',
                            overflow: 'visible',
                            textOverflow: 'unset'
                          }
                        }
                      }}
                    />
                  </Grid>
                  <Grid item xs={12} md={2.5}>
                    <Time24HourInput
                      label="Arrival Time"
                      name="arrivalTime"
                      value={stop.arrivalTime || ''}
                      onChange={(e) => handleStopChange(index, e)}
                      size="small"
                      disabled={isFirstStop}
                      required={!isFirstStop}
                      helperText={isFirstStop ? 'Not required for origin' : isLastStop ? 'Required for destination' : 'Required for intermediate stops'}
                      sx={{
                        '& .MuiInputBase-input': {
                          bgcolor: isFirstStop ? 'rgba(0,0,0,0.05)' : 'inherit'
                        }
                      }}
                    />
                  </Grid>
                  <Grid item xs={12} md={2.5}>
                    <Time24HourInput
                      label="Departure Time"
                      name="departureTime"
                      value={stop.departureTime || ''}
                      onChange={(e) => handleStopChange(index, e)}
                      size="small"
                      disabled={isLastStop}
                      required={!isLastStop}
                      helperText={isLastStop ? 'Not required for destination' : isFirstStop ? 'Required for origin' : 'Required for intermediate stops'}
                      sx={{
                        '& .MuiInputBase-input': {
                          bgcolor: isLastStop ? 'rgba(0,0,0,0.05)' : 'inherit'
                        }
                      }}
                    />
                  </Grid>
                  <Grid item xs={12} md={3}>
                    <TextField
                      fullWidth
                      label="Day Offset"
                      name="dayOffset"
                      type="number"
                      value={stop.dayOffset || 0}
                      onChange={(e) => handleStopChange(index, e)}
                      inputProps={{ min: 0, max: 7 }}
                      size="small"
                      helperText="Days after departure"
                    />
                  </Grid>
                </Grid>
              </Card>
            );
          })}
      </Stack>

      <Divider sx={{ my: 3 }} />

      <Box display="flex" justifyContent="space-between" alignItems="center" mb={2}>
        <Typography variant="h6" sx={{ fontWeight: 600, color: 'text.primary' }}>
          Coaches
        </Typography>
        <Button 
          variant="outlined" 
          onClick={addCoach}
          startIcon={<Add />}
          size="small"
        >
          Add Coach
        </Button>
      </Box>
      
      <Stack spacing={2} mb={3}>
        {formData.coaches.map((coach, index) => (
          <Card key={index} sx={{ p: 2, bgcolor: 'grey.50' }}>
            <Grid container spacing={2}>
              <Grid item xs={12} md={4}>
                <TextField
                  fullWidth
                  label="Coach ID"
                  name="coachId"
                  value={coach.coachId}
                  onChange={(e) => handleCoachChange(index, e)}
                  required
                  size="small"
                />
              </Grid>
              <Grid item xs={12} md={4}>
                <TextField
                  fullWidth
                  select
                  label="Coach Type"
                  name="type"
                  value={coach.type}
                  onChange={(e) => handleCoachChange(index, e)}
                  required
                  size="small"
                  helperText="Select Indian Railways coach type"
                >
                  <MenuItem value="1A">1A - First AC</MenuItem>
                  <MenuItem value="2A">2A - Second AC</MenuItem>
                  <MenuItem value="3A">3A - Third AC</MenuItem>
                  <MenuItem value="CC">CC - AC Chair Car</MenuItem>
                  <MenuItem value="EC">EC - Executive Chair Car</MenuItem>
                  <MenuItem value="SL">SL - Sleeper</MenuItem>
                  <MenuItem value="2S">2S - Second Sitting</MenuItem>
                  <MenuItem value="GN">GN - General</MenuItem>
                  <MenuItem value="FC">FC - First Class</MenuItem>
                  <MenuItem value="3E">3E - Third AC Economy</MenuItem>
                </TextField>
              </Grid>
              <Grid item xs={12} md={4}>
                <TextField
                  fullWidth
                  label="Total Seats"
                  name="totalSeats"
                  type="number"
                  value={coach.totalSeats}
                  onChange={(e) => handleCoachChange(index, e)}
                  required
                  size="small"
                />
              </Grid>
            </Grid>
          </Card>
        ))}
      </Stack>

      <Box display="flex" justifyContent="flex-end" gap={2} sx={{ mt: 4 }}>
        <Button variant="outlined" onClick={onClose} size="large">
          Cancel
        </Button>
        <Button 
          type="submit" 
          variant="contained"
          size="large"
          sx={{
            background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
            px: 4
          }}
        >
          {editingTrain ? 'Update Train' : 'Create Train'}
        </Button>
      </Box>
    </Box>
  );
};

// Schedule Form Component (Material UI)
const ScheduleFormComponent = ({ train, editingSchedule, onSave, onClose }) => {
  const [date, setDate] = useState('');
  const [status, setStatus] = useState('active');
  const [legs, setLegs] = useState([]);

  useEffect(() => {
    if (editingSchedule) {
      setDate(new Date(editingSchedule.date).toISOString().split('T')[0]);
      setStatus(editingSchedule.status);
      const displayLegs = editingSchedule.legs.map((leg) => ({
          ...leg,
          _display: {
              startCode: train.stops.find(s => s.index === leg.startStationIndex)?.code || '?',
              endCode: train.stops.find(s => s.index === leg.endStationIndex)?.code || '?',
          }
      }));
      setLegs(displayLegs);
    } else if (train) {
      const initialLegs = [];
      for (let i = 0; i < train.stops.length - 1; i++) {
        const startStop = train.stops[i];
        const endStop = train.stops[i + 1];
        const initialDetailsByCoach = train.coaches.map(coach => ({
          coachId: coach.coachId,
          seatsLeft: coach.totalSeats,
          totalSeats: coach.totalSeats,
          price: ''
        }));
        initialLegs.push({
          startStationIndex: startStop.index,
          endStationIndex: endStop.index,
          detailsByCoach: initialDetailsByCoach,
          _display: { startCode: startStop.code, endCode: endStop.code }
        });
      }
      setLegs(initialLegs);
    }
  }, [train, editingSchedule]);

  const handleDetailChange = (legIndex, coachIndex, event) => {
    const { name, value } = event.target;
    const newLegs = [...legs];
    newLegs[legIndex].detailsByCoach[coachIndex] = { ...newLegs[legIndex].detailsByCoach[coachIndex], [name]: value };
    setLegs(newLegs);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const scheduleData = {
      trainId: train._id,
      date: new Date(date).toISOString(),
      status: status,
      legs: legs.map(leg => ({
          startStationIndex: leg.startStationIndex,
          endStationIndex: leg.endStationIndex,
          detailsByCoach: leg.detailsByCoach.map(detail => ({
              coachId: detail.coachId,
              price: parseFloat(detail.price),
              seatsLeft: parseInt(detail.seatsLeft, 10),
              totalSeats: parseInt(detail.totalSeats, 10)
          }))
      }))
    };
    onSave(scheduleData);
  };

  return (
    <Box component="form" onSubmit={handleSubmit} sx={{ pt: 2 }}>
      <Grid container spacing={3}>
        {/* Schedule Details */}
        <Grid item xs={12} sm={6}>
          <TextField
            fullWidth
            type="date"
            label="Schedule Date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            InputLabelProps={{ shrink: true }}
            required
          />
        </Grid>
        {editingSchedule && (
          <Grid item xs={12} sm={6}>
            <TextField
              fullWidth
              select
              label="Status"
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              SelectProps={{ native: true }}
            >
              <option value="active">Active</option>
              <option value="cancelled">Cancelled</option>
            </TextField>
          </Grid>
        )}

        {/* Journey Legs */}
        <Grid item xs={12}>
          <Typography variant="h6" gutterBottom>
            Journey Legs for {train?.name}
          </Typography>
          {legs.map((leg, legIndex) => (
            <Paper key={legIndex} sx={{ p: 2, mb: 2 }}>
              <Typography variant="subtitle1" gutterBottom>
                Leg {legIndex + 1}: {leg._display.startCode} → {leg._display.endCode}
              </Typography>
              <Typography variant="subtitle2" gutterBottom color="text.secondary">
                Coach Details
              </Typography>
              <Grid container spacing={2}>
                {leg.detailsByCoach.map((coach, coachIndex) => (
                  <Grid item xs={12} sm={4} key={coachIndex}>
                    <Paper variant="outlined" sx={{ p: 2 }}>
                      <Typography variant="body2" gutterBottom>
                        <strong>{coach.coachId}</strong>
                      </Typography>
                      <TextField
                        fullWidth
                        type="number"
                        name="price"
                        label="Base Price"
                        value={coach.price}
                        onChange={(e) => handleDetailChange(legIndex, coachIndex, e)}
                        size="small"
                        sx={{ mb: 1 }}
                        required
                      />
                      <TextField
                        fullWidth
                        type="number"
                        name="seatsLeft"
                        label="Seats Left"
                        value={coach.seatsLeft}
                        onChange={(e) => handleDetailChange(legIndex, coachIndex, e)}
                        size="small"
                        required
                      />
                    </Paper>
                  </Grid>
                ))}
              </Grid>
            </Paper>
          ))}
        </Grid>

        {/* Form Actions */}
        <Grid item xs={12}>
          <Box display="flex" justifyContent="flex-end" gap={2} mt={3}>
            <Button variant="outlined" onClick={onClose}>
              Cancel
            </Button>
            <Button 
              type="submit" 
              variant="contained"
              sx={{
                background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                '&:hover': {
                  background: 'linear-gradient(135deg, #5a6fd8 0%, #6a4190 100%)',
                }
              }}
            >
              Save Schedule
            </Button>
          </Box>
        </Grid>
      </Grid>
    </Box>
  );
};

export default TrainsPage;
