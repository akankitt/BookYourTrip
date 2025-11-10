import React, { useState, useEffect } from 'react';
import { 
  Grid, 
  Box, 
  Container, 
  Paper, 
  Typography, 
  Button, 
  Card, 
  CardContent, 
  CardActions,
  Dialog,
  DialogTitle,
  DialogContent,
  Chip,
  IconButton,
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
  PlayArrow,
  Stop,
  Close
} from '@mui/icons-material';
import { useAuth } from '../context/AuthContext';
import { 
  getProviderTrains, 
  createTrain, 
  updateTrain, 
  deleteTrain, 
  createSchedule, 
  getAllProviderSchedules,
  getSchedulesForTrain, 
  updateSchedule, 
  deleteSchedule 
} from '../services/apiClient';
import { stationOptions } from '../utils/stationUtils';
import PageHeader from '../components/common/PageHeader';
import DashboardStats from '../components/dashboard/DashboardStats';
import QuickActions from '../components/dashboard/QuickActions';
import RecentActivity from '../components/dashboard/RecentActivity';
import LoadingSpinner from '../components/common/LoadingSpinner';
import ConfirmDialog from '../components/common/ConfirmDialog';
import Time24HourInput from '../components/common/Time24HourInput';
import toast from 'react-hot-toast';

const DashboardPage = () => {
  const { user } = useAuth();
  const [trains, setTrains] = useState([]);
  const [schedules, setSchedules] = useState([]); // All provider schedules for dashboard stats
  const [viewingSchedules, setViewingSchedules] = useState([]); // Schedules for specific train when viewing
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  
  const [isTrainModalOpen, setIsTrainModalOpen] = useState(false);
  const [isScheduleModalOpen, setIsScheduleModalOpen] = useState(false);
  const [deleteDialog, setDeleteDialog] = useState({ open: false, type: '', id: null, name: '' });
  
  const [editingTrain, setEditingTrain] = useState(null);
  const [editingSchedule, setEditingSchedule] = useState(null);
  const [trainForScheduling, setTrainForScheduling] = useState(null);
  const [viewingSchedulesFor, setViewingSchedulesFor] = useState(null);

  const fetchTrains = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await getProviderTrains();
      console.log('[DEBUG] Fetched trains:', data.length);
      setTrains(data);
      
      // Fetch schedules after trains are loaded
      await fetchAllSchedules();
    } catch (err) {
      setError('Failed to fetch trains.');
      toast.error('Failed to load trains');
    } finally {
      setIsLoading(false);
    }
  };

  const fetchAllSchedules = async () => {
    try {
      console.log('[DEBUG] Fetching all provider schedules...');
      const data = await getAllProviderSchedules();
      console.log('[DEBUG] Received schedules from API:', data);
      setSchedules(data);
    } catch (err) {
      console.error('[ERROR] Failed to fetch schedules:', err);
      console.error('[ERROR] Error details:', err.response?.data);
      // Don't show error toast for schedules as it's not critical for dashboard stats
    }
  };

  useEffect(() => {
    fetchTrains();
  }, []);

  const handleSaveTrain = async (trainData) => {
    setIsLoading(true);
    setError(null);
    try {
      if (editingTrain) {
        await updateTrain(editingTrain._id, trainData);
        toast.success('Train updated successfully!');
      } else {
        await createTrain(trainData);
        toast.success('Train created successfully!');
      }
      setIsTrainModalOpen(false);
      setEditingTrain(null);
      fetchTrains();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to save train.');
      toast.error(err.response?.data?.error || 'Failed to save train.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleDeleteTrain = (trainId, trainName) => {
    setDeleteDialog({ 
      open: true, 
      type: 'train', 
      id: trainId, 
      name: trainName 
    });
  };

  const confirmDeleteTrain = async () => {
    setIsLoading(true);
    try {
      await deleteTrain(deleteDialog.id);
      toast.success('Train deleted successfully!');
      fetchTrains();
      setDeleteDialog({ open: false, type: '', id: null, name: '' });
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to delete train.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleViewSchedules = async (train) => {
    if (viewingSchedulesFor?._id === train._id) {
      setViewingSchedulesFor(null);
      setViewingSchedules([]);
      return;
    }
    setViewingSchedulesFor(train);
    setIsLoading(true);
    setError(null);
    try {
      const data = await getSchedulesForTrain(train._id);
      setViewingSchedules(data);
    } catch (err) {
      setError('Failed to fetch schedules.');
      toast.error('Failed to load schedules');
    } finally {
      setIsLoading(false);
    }
  };
  
  const handleSaveSchedule = async (scheduleData) => {
    setIsLoading(true);
    setError(null);
    try {
      console.log('Schedule data being sent:', scheduleData); // Debug log
      if (editingSchedule) {
        await updateSchedule(editingSchedule._id, scheduleData);
        toast.success('Schedule updated successfully!');
      } else {
        await createSchedule(scheduleData);
        toast.success('Schedule created successfully!');
      }
      setIsScheduleModalOpen(false);
      setEditingSchedule(null);
      
      // Refresh both dashboard schedules and specific train schedules if viewing
      await fetchAllSchedules();
      if (viewingSchedulesFor) {
        const data = await getSchedulesForTrain(viewingSchedulesFor._id);
        setViewingSchedules(data);
      }
    } catch (err) {
      console.error('Schedule creation error:', err); // Debug log
      const errorMessage = err.response?.data?.error || 'Failed to save schedule.';
      setError(errorMessage);
      toast.error(errorMessage);
    } finally {
      setIsLoading(false);
    }
  };

  const handleDeleteSchedule = (scheduleId, scheduleDate) => {
    setDeleteDialog({ 
      open: true, 
      type: 'schedule', 
      id: scheduleId, 
      name: `Schedule for ${scheduleDate}` 
    });
  };

  const confirmDeleteSchedule = async () => {
    setIsLoading(true);
    try {
      await deleteSchedule(deleteDialog.id);
      toast.success('Schedule deleted successfully!');
      
      // Refresh both dashboard schedules and specific train schedules if viewing
      await fetchAllSchedules();
      if (viewingSchedulesFor) {
        const data = await getSchedulesForTrain(viewingSchedulesFor._id);
        setViewingSchedules(data);
      }
      setDeleteDialog({ open: false, type: '', id: null, name: '' });
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to delete schedule.');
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
  
  const openScheduleEdit = (schedule) => { 
    setTrainForScheduling(viewingSchedulesFor); 
    setEditingSchedule(schedule); 
    setIsScheduleModalOpen(true); 
  };

  const TrainCard = ({ train }) => (
    <Card 
      sx={{ 
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
        color: 'white',
        transition: 'all 0.3s ease-in-out',
        '&:hover': {
          transform: 'translateY(-8px)',
          boxShadow: '0 12px 40px 0 rgba(102, 126, 234, 0.4)',
        }
      }}
    >
      <CardContent sx={{ flexGrow: 1 }}>
        <Box display="flex" alignItems="flex-start" justifyContent="space-between" mb={2}>
          <Box display="flex" alignItems="center" flex={1}>
            <TrainIcon sx={{ mr: 1.5, fontSize: 32 }} />
            <Typography variant="h6" component="div" sx={{ fontWeight: 600 }}>
              {train.name}
            </Typography>
          </Box>
          <Chip 
            label={`#${train.number}`} 
            size="small" 
            sx={{ 
              bgcolor: 'rgba(255,255,255,0.25)', 
              color: 'white',
              fontWeight: 600
            }} 
          />
        </Box>
        
        <Divider sx={{ bgcolor: 'rgba(255,255,255,0.2)', mb: 2 }} />
        
        <Stack spacing={1}>
          <Box display="flex" alignItems="center">
            <Typography variant="body2" sx={{ opacity: 0.9, fontWeight: 500 }}>
              Route:
            </Typography>
            <Typography variant="body2" sx={{ ml: 1, fontWeight: 600 }}>
              {train.startStationCode} → {train.endStationCode}
            </Typography>
          </Box>
          <Box display="flex" alignItems="center">
            <Typography variant="body2" sx={{ opacity: 0.9, fontWeight: 500 }}>
              Stops:
            </Typography>
            <Typography variant="body2" sx={{ ml: 1, fontWeight: 600 }}>
              {train.stops?.length || 0}
            </Typography>
          </Box>
        </Stack>
      </CardContent>
      
      <CardActions sx={{ flexDirection: 'column', gap: 1, p: 2, pt: 0 }}>
        <Button 
          fullWidth
          size="medium"
          variant="contained"
          startIcon={<Visibility />}
          onClick={() => handleViewSchedules(train)}
          sx={{ 
            color: 'white', 
            bgcolor: 'rgba(255,255,255,0.15)',
            '&:hover': { bgcolor: 'rgba(255,255,255,0.25)' },
            fontWeight: 600
          }}
        >
          {viewingSchedulesFor?._id === train._id ? 'Hide' : 'View'} Schedules
        </Button>
        
        <Box display="flex" gap={1} width="100%">
          <Button 
            fullWidth
            size="small"
            variant="contained"
            startIcon={<Add />}
            onClick={() => openScheduleCreate(train)}
            sx={{ 
              bgcolor: 'rgba(76, 175, 80, 0.9)',
              '&:hover': { bgcolor: 'rgba(76, 175, 80, 1)' }
            }}
          >
            Schedule
          </Button>
          <IconButton 
            size="small" 
            onClick={() => openTrainEdit(train)}
            sx={{ 
              color: 'white', 
              bgcolor: 'rgba(255, 193, 7, 0.9)',
              '&:hover': { bgcolor: 'rgba(255, 193, 7, 1)' }
            }}
          >
            <Edit />
          </IconButton>
          <IconButton 
            size="small" 
            onClick={() => handleDeleteTrain(train._id, train.name)}
            sx={{ 
              color: 'white', 
              bgcolor: 'rgba(244, 67, 54, 0.9)',
              '&:hover': { bgcolor: 'rgba(244, 67, 54, 1)' }
            }}
          >
            <Delete />
          </IconButton>
        </Box>
      </CardActions>
    </Card>
  );

  const ScheduleCard = ({ schedule }) => (
    <Card 
      sx={{ 
        mb: 2,
        transition: 'all 0.2s ease-in-out',
        '&:hover': {
          boxShadow: 3,
          transform: 'translateX(4px)'
        }
      }}
    >
      <CardContent>
        <Box display="flex" alignItems="center" justifyContent="space-between">
          <Box display="flex" alignItems="center" flex={1}>
            <Box 
              sx={{ 
                bgcolor: schedule.status === 'active' ? 'success.light' : 'error.light',
                borderRadius: 2,
                p: 1.5,
                mr: 2,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}
            >
              <ScheduleIcon 
                sx={{ 
                  color: schedule.status === 'active' ? 'success.dark' : 'error.dark',
                  fontSize: 28
                }} 
              />
            </Box>
            <Box>
              <Typography variant="h6" sx={{ fontWeight: 600 }}>
                {new Date(schedule.date).toLocaleDateString('en-US', {
                  year: 'numeric', 
                  month: 'long', 
                  day: 'numeric', 
                  timeZone: 'UTC'
                })}
              </Typography>
              <Chip 
                label={schedule.status.toUpperCase()} 
                size="small"
                color={schedule.status === 'active' ? 'success' : 'error'}
                sx={{ mt: 0.5, fontWeight: 600 }}
              />
            </Box>
          </Box>
          <Box display="flex" gap={1}>
            <IconButton 
              onClick={() => openScheduleEdit(schedule)}
              sx={{ 
                bgcolor: 'warning.light',
                '&:hover': { bgcolor: 'warning.main', color: 'white' }
              }}
            >
              <Edit />
            </IconButton>
            <IconButton 
              onClick={() => handleDeleteSchedule(schedule._id, new Date(schedule.date).toLocaleDateString())}
              sx={{ 
                bgcolor: 'error.light',
                '&:hover': { bgcolor: 'error.main', color: 'white' }
              }}
            >
              <Delete />
            </IconButton>
          </Box>
        </Box>
      </CardContent>
    </Card>
  );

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
              }}
              renderInput={(params) => (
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
              }}
              renderInput={(params) => (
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
        </Box>
        
        <Stack spacing={2} mb={3}>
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

  const ScheduleFormComponent = ({ train, editingSchedule, onSave, onClose }) => {
    const [formData, setFormData] = useState({
      trainId: train?._id || '',
      date: '',
      status: 'active',
      legs: []
    });

    // Generate legs data from train information
    const generateLegsFromTrain = (trainData) => {
      console.log('🔧 Generating legs from train:', trainData);
      
      if (!trainData || !trainData.stops || !trainData.coaches) {
        console.log('❌ Missing train data:', { 
          hasStops: !!trainData?.stops, 
          hasCoaches: !!trainData?.coaches 
        });
        return [];
      }

      const legs = [];
      // Create legs for each consecutive pair of stops
      for (let i = 0; i < trainData.stops.length - 1; i++) {
        const startStationIndex = i;
        const endStationIndex = i + 1;
        
        // Create coach details for each coach
        const detailsByCoach = trainData.coaches.map(coach => ({
          coachId: coach.coachId,
          seatsLeft: parseInt(coach.totalSeats) || 0, // Ensure it's a number
          totalSeats: parseInt(coach.totalSeats) || 0,
          price: 100 // Default price - can be customized later
        }));

        legs.push({
          startStationIndex,
          endStationIndex,
          detailsByCoach
        });
      }
      
      console.log('✅ Generated legs:', { 
        count: legs.length, 
        expectedStops: trainData.stops.length,
        coachesPerLeg: legs[0]?.detailsByCoach?.length || 0
      });
      
      return legs;
    };

    useEffect(() => {
      if (editingSchedule) {
        setFormData({
          ...editingSchedule,
          date: editingSchedule.date ? new Date(editingSchedule.date).toISOString().split('T')[0] : ''
        });
      } else if (train) {
        const legs = generateLegsFromTrain(train);
        setFormData(prev => ({ 
          ...prev, 
          trainId: train._id,
          legs: legs
        }));
      }
    }, [editingSchedule, train]);

    const handleChange = (e) => {
      const { name, value } = e.target;
      setFormData(prev => ({ ...prev, [name]: value }));
    };

    const handleSubmit = (e) => {
      e.preventDefault();
      console.log('📝 Submitting schedule form with data:', JSON.stringify(formData, null, 2));
      
      // Validate before submitting
      if (!formData.trainId) {
        toast.error('Train ID is missing');
        return;
      }
      
      if (!formData.date) {
        toast.error('Date is required');
        return;
      }
      
      if (!formData.legs || formData.legs.length === 0) {
        toast.error('No schedule legs generated. Please ensure train has stops and coaches.');
        return;
      }
      
      console.log('✅ Form validation passed, calling onSave...');
      onSave(formData);
    };

    return (
      <Box component="form" onSubmit={handleSubmit} sx={{ mt: 2 }}>
        {train && (
          <Paper 
            elevation={0}
            sx={{ 
              p: 3, 
              mb: 3,
              background: 'linear-gradient(135deg, rgba(102, 126, 234, 0.1) 0%, rgba(118, 75, 162, 0.1) 100%)',
              border: '1px solid rgba(102, 126, 234, 0.2)',
              borderRadius: 2
            }}
          >
            <Box display="flex" alignItems="center" mb={1}>
              <TrainIcon sx={{ mr: 1, color: 'primary.main' }} />
              <Typography variant="h6" sx={{ fontWeight: 600 }}>
                {train.name}
              </Typography>
              <Chip 
                label={`#${train.number}`} 
                size="small" 
                sx={{ ml: 2 }} 
              />
            </Box>
            <Typography variant="body2" color="text.secondary">
              Route: <strong>{train.startStationCode} → {train.endStationCode}</strong>
            </Typography>
          </Paper>
        )}

        <Grid container spacing={3}>
          <Grid item xs={12} md={6}>
            <TextField
              fullWidth
              label="Date"
              name="date"
              type="date"
              value={formData.date}
              onChange={handleChange}
              required
              InputLabelProps={{ shrink: true }}
            />
          </Grid>
          <Grid item xs={12} md={6}>
            <TextField
              fullWidth
              label="Status"
              name="status"
              select
              value={formData.status}
              onChange={handleChange}
              required
              SelectProps={{
                native: true,
              }}
            >
              <option value="active">Active</option>
              <option value="cancelled">Cancelled</option>
            </TextField>
          </Grid>
          
          {/* Show generated legs information */}
          {formData.legs.length > 0 && (
            <Grid item xs={12}>
              <Paper sx={{ p: 2, bgcolor: 'info.lighter' }}>
                <Typography variant="body2" color="info.dark" sx={{ fontWeight: 600, mb: 1 }}>
                  Schedule Configuration
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  • {formData.legs.length} route segments will be created
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  • {train?.coaches?.length || 0} coach types configured
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  • Default pricing: ₹100 per segment (can be customized later)
                </Typography>
              </Paper>
            </Grid>
          )}
        </Grid>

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
            {editingSchedule ? 'Update Schedule' : 'Create Schedule'}
          </Button>
        </Box>
      </Box>
    );
  };

  if (isLoading && trains.length === 0) {
    return <LoadingSpinner message="Loading dashboard..." />;
  }

  return (
    <Container maxWidth="xl" sx={{ py: 4 }}>
      {/* Header Section */}
      <Box mb={4}>
        <PageHeader
          title={`Welcome back, ${user?.name || 'Provider'}!`}
          subtitle="Manage your trains and schedules from your dashboard"
        />
      </Box>

      {error && (
        <Alert severity="error" sx={{ mb: 3 }} onClose={() => setError(null)}>
          {error}
        </Alert>
      )}

      {/* Stats Section */}
      <Box mb={4}>
        <DashboardStats trains={trains} schedules={schedules} />
      </Box>

      {/* Main Content Grid */}
      <Grid container spacing={3}>
        {/* Sidebar Section */}
        <Grid item xs={12} lg={4}>
          <Stack spacing={3}>
            <QuickActions onCreateTrain={openTrainCreate} />
            <RecentActivity trains={trains} schedules={schedules} />
          </Stack>
        </Grid>

        {/* Main Content Section */}
        <Grid item xs={12} lg={8}>
          <Stack spacing={3}>
            {/* Train Management Section */}
            <Paper 
              elevation={2}
              sx={{ 
                p: 3,
                borderRadius: 2,
                background: 'linear-gradient(135deg, rgba(102, 126, 234, 0.05) 0%, rgba(118, 75, 162, 0.05) 100%)',
              }}
            >
              <Box display="flex" justifyContent="space-between" alignItems="center" mb={3}>
                <Typography variant="h5" sx={{ fontWeight: 700 }}>
                  Your Trains
                </Typography>
                <Chip 
                  label={`${trains.length} Train${trains.length !== 1 ? 's' : ''}`}
                  color="primary"
                  sx={{ fontWeight: 600 }}
                />
              </Box>

              {trains.length === 0 ? (
                <Box textAlign="center" py={6}>
                  <Box 
                    sx={{ 
                      display: 'inline-flex',
                      p: 3,
                      borderRadius: '50%',
                      bgcolor: 'primary.lighter',
                      mb: 2
                    }}
                  >
                    <TrainIcon sx={{ fontSize: 48, color: 'primary.main' }} />
                  </Box>
                  <Typography variant="h6" color="text.secondary" gutterBottom sx={{ fontWeight: 600 }}>
                    No trains found
                  </Typography>
                  <Typography variant="body2" color="text.secondary" mb={3}>
                    Get started by adding your first train to the system
                  </Typography>
                </Box>
              ) : (
                <Grid container spacing={2.5}>
                  {trains.map(train => (
                    <Grid item xs={12} md={6} key={train._id}>
                      <TrainCard train={train} />
                    </Grid>
                  ))}
                </Grid>
              )}
            </Paper>

            {/* Schedule List Section */}
            {viewingSchedulesFor && (
              <Paper 
                elevation={2}
                sx={{ 
                  p: 3,
                  borderRadius: 2
                }}
              >
                <Box display="flex" justifyContent="space-between" alignItems="center" mb={3}>
                  <Box>
                    <Typography variant="h5" sx={{ fontWeight: 700 }}>
                      Schedules
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      {viewingSchedulesFor.name} (#{viewingSchedulesFor.number})
                    </Typography>
                  </Box>
                  <Box display="flex" gap={1}>
                    <Button 
                      variant="contained" 
                      startIcon={<Add />}
                      onClick={() => openScheduleCreate(viewingSchedulesFor)}
                      color="success"
                      size="small"
                    >
                      Add Schedule
                    </Button>
                    <IconButton 
                      onClick={() => setViewingSchedulesFor(null)}
                      size="small"
                    >
                      <Close />
                    </IconButton>
                  </Box>
                </Box>

                {viewingSchedules.length === 0 ? (
                  <Box textAlign="center" py={5}>
                    <Box 
                      sx={{ 
                        display: 'inline-flex',
                        p: 3,
                        borderRadius: '50%',
                        bgcolor: 'success.lighter',
                        mb: 2
                      }}
                    >
                      <ScheduleIcon sx={{ fontSize: 48, color: 'success.main' }} />
                    </Box>
                    <Typography variant="h6" color="text.secondary" gutterBottom sx={{ fontWeight: 600 }}>
                      No schedules yet
                    </Typography>
                    <Typography variant="body2" color="text.secondary" mb={3}>
                      Create a schedule for this train
                    </Typography>
                    <Button 
                      variant="contained" 
                      startIcon={<Add />}
                      onClick={() => openScheduleCreate(viewingSchedulesFor)}
                      color="success"
                    >
                      Add Schedule
                    </Button>
                  </Box>
                ) : (
                  <Box>
                    {viewingSchedules.map(schedule => (
                      <ScheduleCard key={schedule._id} schedule={schedule} />
                    ))}
                  </Box>
                )}
              </Paper>
            )}
          </Stack>
        </Grid>
      </Grid>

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
      
      {/* Loading Backdrop */}
      <Backdrop 
        sx={{ color: '#fff', zIndex: (theme) => theme.zIndex.drawer + 1 }} 
        open={isLoading}
      >
        <CircularProgress color="inherit" />
      </Backdrop>

      {/* Delete Confirmation Dialog */}
      <ConfirmDialog
        open={deleteDialog.open}
        onClose={() => setDeleteDialog({ open: false, type: '', id: null, name: '' })}
        onConfirm={deleteDialog.type === 'train' ? confirmDeleteTrain : confirmDeleteSchedule}
        title={`Delete ${deleteDialog.type === 'train' ? 'Train' : 'Schedule'}`}
        message={`Are you sure you want to delete "${deleteDialog.name}"? This action cannot be undone.`}
        confirmText="Delete"
        confirmColor="error"
      />
    </Container>
  );
};

export default DashboardPage;