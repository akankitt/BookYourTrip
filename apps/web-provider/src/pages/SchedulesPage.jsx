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
  Typography,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  Chip,
  IconButton,
  Alert,
  Backdrop,
  CircularProgress,
  TextField
} from '@mui/material';
import { 
  Add, 
  Train as TrainIcon, 
  Schedule as ScheduleIcon, 
  Edit, 
  Delete, 
  CalendarToday 
} from '@mui/icons-material';
import { 
  getProviderTrains, 
  getSchedulesForTrain,
  createSchedule,
  updateSchedule,
  deleteSchedule,
  calculatePrice
} from '../services/apiClient';
import LoadingSpinner from '../components/common/LoadingSpinner';
import toast from 'react-hot-toast';

const SchedulesPage = () => {
  const [trains, setTrains] = useState([]);
  const [selectedTrain, setSelectedTrain] = useState(null);
  const [schedules, setSchedules] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const [isScheduleModalOpen, setIsScheduleModalOpen] = useState(false);
  const [editingSchedule, setEditingSchedule] = useState(null);
  const [deleteDialog, setDeleteDialog] = useState({ open: false, type: '', id: null, name: '' });

  useEffect(() => {
    fetchTrains();
  }, []);

  const fetchTrains = async () => {
    setIsLoading(true);
    try {
      const data = await getProviderTrains();
      setTrains(data);
      if (data.length > 0) {
        setSelectedTrain(data[0]);
        await fetchSchedulesForTrain(data[0]._id);
      }
    } catch (err) {
      toast.error('Failed to load trains');
    } finally {
      setIsLoading(false);
    }
  };

  const fetchSchedulesForTrain = async (trainId) => {
    if (!trainId) return;
    
    setIsLoading(true);
    try {
      const scheduleData = await getSchedulesForTrain(trainId);
      setSchedules(scheduleData);
    } catch (err) {
      toast.error('Failed to load schedules');
      setSchedules([]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleTrainChange = (event) => {
    const train = trains.find(t => t._id === event.target.value);
    setSelectedTrain(train);
    if (train) {
      fetchSchedulesForTrain(train._id);
    }
  };

  const handleSaveSchedule = async (scheduleData) => {
    setIsLoading(true);
    try {
      if (editingSchedule) {
        await updateSchedule(editingSchedule._id, scheduleData);
        toast.success('Schedule updated successfully');
      } else {
        await createSchedule(scheduleData);
        toast.success('Schedule created successfully');
      }
      setIsScheduleModalOpen(false);
      setEditingSchedule(null);
      if (selectedTrain) {
        await fetchSchedulesForTrain(selectedTrain._id);
      }
    } catch (err) {
      toast.error('Failed to save schedule' + (err.response?.data?.error ? `: ${err.response.data.error}` : ''));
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
    const { id } = deleteDialog;
    setIsLoading(true);
    try {
      await deleteSchedule(id);
      toast.success('Schedule deleted successfully');
      if (selectedTrain) {
        await fetchSchedulesForTrain(selectedTrain._id);
      }
      setDeleteDialog({ open: false, type: '', id: null, name: '' });
    } catch (err) {
      toast.error('Failed to delete schedule');
    } finally {
      setIsLoading(false);
    }
  };

  const openScheduleCreate = () => {
    if (!selectedTrain) {
      toast.error('Please select a train first');
      return;
    }
    setEditingSchedule(null);
    setIsScheduleModalOpen(true);
  };

  const openScheduleEdit = (schedule) => {
    setEditingSchedule(schedule);
    setIsScheduleModalOpen(true);
  };

  const ScheduleFormComponent = ({ train, editingSchedule, onSave, onClose }) => {
    const [formData, setFormData] = useState({
      trainId: train?._id || '',
      date: '',
      status: 'active',
      legs: []
    });

    // Generate legs array based on train stops and coaches with simple base pricing
    const generateLegs = (train) => {
      if (!train?.stops || !train?.coaches || train.stops.length < 2) {
        return [];
      }

      const numberOfLegs = train.stops.length - 1;
      const legs = [];
      
      for (let i = 0; i < numberOfLegs; i++) {
        const detailsByCoach = train.coaches.map(coach => {
          // Simple base price calculation based on distance and coach type
          let basePrice = 100 + (i * 50); // Base price increases with distance
          
          // Basic coach type adjustments
          if (coach.coachId.toLowerCase().includes('ac')) {
            basePrice *= 1.5; // AC coaches cost 50% more
          } else if (coach.coachId.toLowerCase().includes('sleeper')) {
            basePrice *= 1.2; // Sleeper coaches cost 20% more
          }
          
          return {
            coachId: coach.coachId,
            seatsLeft: coach.totalSeats,
            totalSeats: coach.totalSeats,
            price: Math.round(basePrice)
          };
        });
        
        legs.push({
          startStationIndex: i,
          endStationIndex: i + 1,
          detailsByCoach
        });
      }
      
      return legs;
    };

    useEffect(() => {
      if (editingSchedule) {
        setFormData({
          ...editingSchedule,
          date: editingSchedule.date ? new Date(editingSchedule.date).toISOString().split('T')[0] : ''
        });
      } else if (train) {
        const legs = generateLegs(train);
        setFormData(prev => ({ 
          ...prev, 
          trainId: train._id,
          legs
        }));
      }
    }, [editingSchedule, train]);

    const handleChange = (e) => {
      const { name, value } = e.target;
      setFormData(prev => ({ ...prev, [name]: value }));
    };

    const handleSubmit = (e) => {
      e.preventDefault();
      
      // Validate required fields before submitting
      if (!formData.trainId) {
        toast.error('Train ID is required');
        return;
      }
      
      if (!formData.date) {
        toast.error('Date is required');
        return;
      }
      
      if (!formData.legs || formData.legs.length === 0) {
        toast.error('Legs data is missing. Please select a train with stops and coaches.');
        return;
      }
      
      // Validate and sanitize data for backend compliance
      const sanitizedFormData = {
        trainId: formData.trainId,
        date: new Date(formData.date).toISOString(), // Convert to ISO string for backend
        status: formData.status,
        legs: formData.legs.map(leg => ({
          startStationIndex: parseInt(leg.startStationIndex, 10),
          endStationIndex: parseInt(leg.endStationIndex, 10),
          detailsByCoach: leg.detailsByCoach.map(coach => {
            const price = parseFloat(coach.price);
            const seatsLeft = parseInt(coach.seatsLeft, 10);
            const totalSeats = parseInt(coach.totalSeats, 10);
            
            // Validate price is non-negative (backend requirement)
            if (isNaN(price) || price < 0) {
              toast.error(`Invalid price for coach ${coach.coachId}. Price must be 0 or greater.`);
              throw new Error('Invalid price');
            }
            
            // Validate seats
            if (isNaN(seatsLeft) || seatsLeft < 0) {
              toast.error(`Invalid seats left for coach ${coach.coachId}.`);
              throw new Error('Invalid seats left');
            }
            
            if (isNaN(totalSeats) || totalSeats <= 0) {
              toast.error(`Invalid total seats for coach ${coach.coachId}.`);
              throw new Error('Invalid total seats');
            }
            
            if (seatsLeft > totalSeats) {
              toast.error(`Seats left cannot exceed total seats for coach ${coach.coachId}.`);
              throw new Error('Seats left exceeds total seats');
            }
            
            return {
              coachId: coach.coachId,
              seatsLeft,
              totalSeats,
              price
            };
          })
        }))
      };
      
      // Additional validation: Check if date is in the future (backend requirement)
      const scheduleDate = new Date(formData.date);
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      
      if (scheduleDate <= today && !editingSchedule) {
        toast.error('Schedule date must be in the future.');
        return;
      }
      
      onSave(sanitizedFormData);
    };

    return (
      <Box component="form" onSubmit={handleSubmit} sx={{ pt: 2 }}>
        <Grid container spacing={3} sx={{ mt: 1 }}>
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
              sx={{ mb: 2 }}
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
              sx={{ mb: 2 }}
              SelectProps={{
                native: true,
              }}
            >
              <option value="active">Active</option>
              <option value="cancelled">Cancelled</option>
            </TextField>
          </Grid>
        </Grid>

        {/* Base Pricing Information */}
        <Card sx={{ mt: 2, p: 2, bgcolor: 'rgba(33, 150, 243, 0.1)', border: '1px solid rgba(33, 150, 243, 0.3)' }}>
          <Typography variant="h6" gutterBottom color="primary">
            💰 Base Pricing Setup
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            Set your <strong>base prices</strong> for each route segment and coach type. 
            The system will automatically apply dynamic pricing (demand, urgency, day-of-week) on top of these base prices.
          </Typography>
          
          <Box sx={{ p: 2, bgcolor: 'rgba(76, 175, 80, 0.1)', borderRadius: 1, border: '1px solid rgba(76, 175, 80, 0.3)' }}>
            <Typography variant="subtitle2" color="success.main" gutterBottom>
              � How Dynamic Pricing Works:
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ fontSize: '0.875rem' }}>
              <strong>Your Base Price</strong> + <strong>System Surcharges</strong> = <strong>Final Customer Price</strong>
            </Typography>
            <Box sx={{ ml: 2, mt: 1 }}>
              <Typography variant="caption" color="text.secondary" display="block">
                • <strong>Urgency:</strong> +10-50% closer to departure
              </Typography>
              <Typography variant="caption" color="text.secondary" display="block">
                • <strong>Demand:</strong> +15-80% as seats fill up
              </Typography>
              <Typography variant="caption" color="text.secondary" display="block">
                • <strong>Day-of-Week:</strong> +15-20% on weekends
              </Typography>
            </Box>
          </Box>
        </Card>

        {train && (
          <>
            <Card sx={{ mt: 2, p: 2, bgcolor: 'grey.50' }}>
              <Typography variant="h6" gutterBottom>
                Train Details
              </Typography>
              <Typography variant="body2">
                <strong>Name:</strong> {train.name} (#{train.number})
              </Typography>
              <Typography variant="body2">
                <strong>Route:</strong> {train.startStationCode} → {train.endStationCode}
              </Typography>
              <Typography variant="body2">
                <strong>Stops:</strong> {train.stops?.length || 0} stations
              </Typography>
              <Typography variant="body2">
                <strong>Coaches:</strong> {train.coaches?.length || 0} coaches
              </Typography>
            </Card>

            {formData.legs.length > 0 && (
              <Card sx={{ mt: 2, p: 2, bgcolor: 'rgba(76, 175, 80, 0.05)', border: '1px solid rgba(76, 175, 80, 0.3)' }}>
                <Typography variant="h6" gutterBottom color="success.main">
                  ✅ Schedule Legs & Pricing
                </Typography>
                <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                  {formData.legs.length} route segment{formData.legs.length !== 1 ? 's' : ''} with pricing for {train.coaches?.length} coach type{train.coaches?.length !== 1 ? 's' : ''}
                </Typography>
                
                {/* Route visualization */}
                <Box sx={{ mb: 2, p: 2, bgcolor: 'rgba(33, 150, 243, 0.1)', borderRadius: 1 }}>
                  <Typography variant="subtitle2" gutterBottom color="primary">
                    🚂 Train Route:
                  </Typography>
                  <Box sx={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 1 }}>
                    {train.stops?.map((stop, index) => (
                      <React.Fragment key={index}>
                        <Chip 
                          label={stop.code || `Stop ${index + 1}`} 
                          size="small" 
                          variant="filled"
                          color="primary"
                        />
                        {index < train.stops.length - 1 && (
                          <Box sx={{ 
                            display: 'flex', 
                            alignItems: 'center', 
                            color: 'success.main',
                            fontSize: '0.8rem',
                            fontWeight: 'bold'
                          }}>
                            ──→
                            <Chip 
                              label={`LEG ${index + 1}`} 
                              size="small" 
                              color="success"
                              sx={{ mx: 0.5, fontSize: '0.6rem' }}
                            />
                            ──→
                          </Box>
                        )}
                      </React.Fragment>
                    ))}
                  </Box>
                </Box>

                {/* Base pricing configuration */}
                <Typography variant="subtitle2" gutterBottom>
                  Base Pricing Configuration:
                </Typography>
                {formData.legs.map((leg, legIndex) => (
                  <Card key={legIndex} sx={{ mb: 2, p: 2, bgcolor: 'white', border: '1px solid rgba(0,0,0,0.1)' }}>
                    <Typography variant="body2" fontWeight="medium" gutterBottom color="primary">
                      Leg {legIndex + 1}: {train.stops?.[legIndex]?.code || `Stop ${legIndex + 1}`} → {train.stops?.[legIndex + 1]?.code || `Stop ${legIndex + 2}`}
                    </Typography>
                    
                    <Grid container spacing={2}>
                      {leg.detailsByCoach.map((coach, coachIndex) => (
                        <Grid item xs={12} md={6} key={coachIndex}>
                          <Box sx={{ p: 2, bgcolor: 'rgba(244, 245, 247, 0.8)', borderRadius: 1, border: '1px solid rgba(0,0,0,0.08)' }}>
                            <Typography variant="caption" color="text.secondary" gutterBottom display="block">
                              Coach {coach.coachId} ({coach.seatsLeft}/{coach.totalSeats} seats available)
                            </Typography>
                            <TextField
                              fullWidth
                              label="Base Price (₹)"
                              type="number"
                              value={coach.price}
                              onChange={(e) => {
                                const newPrice = parseFloat(e.target.value);
                                // Validate price is non-negative
                                if (isNaN(newPrice) || newPrice < 0) {
                                  toast.error('Price must be 0 or greater');
                                  return;
                                }
                                const updatedLegs = [...formData.legs];
                                updatedLegs[legIndex].detailsByCoach[coachIndex].price = newPrice;
                                setFormData(prev => ({ ...prev, legs: updatedLegs }));
                              }}
                              inputProps={{ min: 0, max: 50000, step: 10 }}
                              size="small"
                              sx={{ mt: 1 }}
                              required
                            />
                            <Typography variant="caption" color="info.main" display="block" sx={{ mt: 0.5, fontWeight: 'medium' }}>
                              Final price = Base price + Dynamic surcharges
                            </Typography>
                          </Box>
                        </Grid>
                      ))}
                    </Grid>
                  </Card>
                ))}
              </Card>
            )}
          </>
        )}

        <Box display="flex" justifyContent="flex-end" gap={2} sx={{ mt: 3 }}>
          <Button variant="outlined" onClick={onClose}>
            Cancel
          </Button>
          <Button 
            type="submit" 
            variant="contained"
            sx={{
              background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
            }}
          >
            {editingSchedule ? 'Update Schedule' : 'Create Schedule'}
          </Button>
        </Box>
      </Box>
    );
  };

  // Enhanced Schedule Card Component
  const ScheduleCard = ({ schedule }) => {
    const scheduleDate = new Date(schedule.date);
    const today = new Date();
    const isUpcoming = scheduleDate > today;
    const isPast = scheduleDate < today;
    const isToday = scheduleDate.toDateString() === today.toDateString();
    
    let statusColor = 'default';
    let statusBg = 'rgba(158, 158, 158, 0.1)';
    
    if (schedule.status === 'active') {
      if (isToday) {
        statusColor = 'warning';
        statusBg = 'rgba(255, 193, 7, 0.1)';
      } else if (isUpcoming) {
        statusColor = 'success';
        statusBg = 'rgba(76, 175, 80, 0.1)';
      } else {
        statusColor = 'default';
        statusBg = 'rgba(158, 158, 158, 0.1)';
      }
    } else {
      statusColor = 'error';
      statusBg = 'rgba(244, 67, 54, 0.1)';
    }

    return (
      <Card 
        sx={{ 
          height: '100%',
          background: 'linear-gradient(135deg, rgba(255, 255, 255, 0.9) 0%, rgba(248, 249, 250, 0.9) 100%)',
          border: `1px solid ${statusColor === 'success' ? 'rgba(76, 175, 80, 0.3)' : 
                   statusColor === 'warning' ? 'rgba(255, 193, 7, 0.3)' :
                   statusColor === 'error' ? 'rgba(244, 67, 54, 0.3)' : 'rgba(158, 158, 158, 0.2)'}`,
          borderRadius: 3,
          position: 'relative',
          overflow: 'hidden',
          transition: 'all 0.3s ease',
          '&:hover': {
            transform: 'translateY(-4px)',
            boxShadow: `0 8px 25px 0 ${statusColor === 'success' ? 'rgba(76, 175, 80, 0.3)' : 
                       statusColor === 'warning' ? 'rgba(255, 193, 7, 0.3)' :
                       statusColor === 'error' ? 'rgba(244, 67, 54, 0.3)' : 'rgba(0, 0, 0, 0.15)'}`,
          },
          '&::before': {
            content: '""',
            position: 'absolute',
            top: 0,
            left: 0,
            width: '100%',
            height: 4,
            background: statusColor === 'success' ? 'linear-gradient(90deg, #4caf50, #8bc34a)' : 
                       statusColor === 'warning' ? 'linear-gradient(90deg, #ffc107, #ff9800)' :
                       statusColor === 'error' ? 'linear-gradient(90deg, #f44336, #e91e63)' : 
                       'linear-gradient(90deg, #9e9e9e, #bdbdbd)'
          }
        }}
      >
        <CardContent sx={{ p: 3, position: 'relative' }}>
          {/* Date and Day Display */}
          <Box display="flex" alignItems="center" justifyContent="space-between" mb={2}>
            <Box display="flex" alignItems="center">
              <Box sx={{
                background: statusBg,
                borderRadius: 3,
                p: 2,
                mr: 2,
                border: `1px solid ${statusColor === 'success' ? 'rgba(76, 175, 80, 0.3)' : 
                         statusColor === 'warning' ? 'rgba(255, 193, 7, 0.3)' :
                         statusColor === 'error' ? 'rgba(244, 67, 54, 0.3)' : 'rgba(158, 158, 158, 0.2)'}`,
                boxShadow: `0 2px 8px ${statusColor === 'success' ? 'rgba(76, 175, 80, 0.15)' : 
                           statusColor === 'warning' ? 'rgba(255, 193, 7, 0.15)' :
                           statusColor === 'error' ? 'rgba(244, 67, 54, 0.15)' : 'rgba(158, 158, 158, 0.1)'}`,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                minWidth: 48,
                minHeight: 48
              }}>
                <CalendarToday sx={{ 
                  color: statusColor === 'success' ? 'success.main' : 
                         statusColor === 'warning' ? 'warning.main' :
                         statusColor === 'error' ? 'error.main' : 'text.secondary',
                  fontSize: 24,
                  filter: 'drop-shadow(0 1px 2px rgba(0,0,0,0.1))'
                }} />
              </Box>
              <Box>
                <Typography variant="h6" sx={{ fontWeight: 600, color: 'text.primary', lineHeight: 1.2 }}>
                  {scheduleDate.toLocaleDateString('en-US', {
                    month: 'short', 
                    day: 'numeric',
                    year: 'numeric',
                    timeZone: 'UTC'
                  })}
                </Typography>
                <Typography variant="body2" color="text.secondary" sx={{ fontSize: '0.85rem' }}>
                  {scheduleDate.toLocaleDateString('en-US', { weekday: 'long', timeZone: 'UTC' })}
                  {isToday && ' • Today'}
                  {isUpcoming && !isToday && ' • Upcoming'}
                  {isPast && ' • Completed'}
                </Typography>
              </Box>
            </Box>
            
            {/* Status Chip */}
            <Chip 
              label={schedule.status.charAt(0).toUpperCase() + schedule.status.slice(1)} 
              size="small"
              sx={{
                fontWeight: 600,
                bgcolor: statusBg,
                color: statusColor === 'success' ? 'success.main' : 
                       statusColor === 'warning' ? 'warning.main' :
                       statusColor === 'error' ? 'error.main' : 'text.secondary',
                border: `1px solid ${statusColor === 'success' ? 'rgba(76, 175, 80, 0.3)' : 
                         statusColor === 'warning' ? 'rgba(255, 193, 7, 0.3)' :
                         statusColor === 'error' ? 'rgba(244, 67, 54, 0.3)' : 'rgba(158, 158, 158, 0.2)'}`,
                '& .MuiChip-label': { px: 2, py: 0.5 }
              }}
            />
          </Box>

          {/* Schedule Info */}
          <Box sx={{ mb: 3 }}>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
              <strong>Train:</strong> {selectedTrain?.name} (#{selectedTrain?.number})
            </Typography>
            <Typography variant="body2" color="text.secondary">
              <strong>Route:</strong> {selectedTrain?.startStationCode} → {selectedTrain?.endStationCode}
            </Typography>
          </Box>

          {/* Quick Stats */}
          <Box sx={{ 
            display: 'flex', 
            justifyContent: 'space-between', 
            alignItems: 'center',
            mb: 3,
            p: 2,
            bgcolor: 'rgba(0, 0, 0, 0.02)',
            borderRadius: 2,
            border: '1px solid rgba(0, 0, 0, 0.06)'
          }}>
            <Box textAlign="center">
              <Typography variant="caption" color="text.secondary" display="block">
                Legs
              </Typography>
              <Typography variant="h6" sx={{ fontWeight: 600, color: 'primary.main' }}>
                {schedule.legs?.length || 0}
              </Typography>
            </Box>
            <Box textAlign="center">
              <Typography variant="caption" color="text.secondary" display="block">
                Coach Types
              </Typography>
              <Typography variant="h6" sx={{ fontWeight: 600, color: 'primary.main' }}>
                {schedule.legs?.[0]?.detailsByCoach?.length || 0}
              </Typography>
            </Box>
            <Box textAlign="center">
              <Typography variant="caption" color="text.secondary" display="block">
                Total Seats
              </Typography>
              <Typography variant="h6" sx={{ fontWeight: 600, color: 'primary.main' }}>
                {schedule.legs?.[0]?.detailsByCoach?.reduce((sum, coach) => sum + coach.totalSeats, 0) || 0}
              </Typography>
            </Box>
          </Box>

          {/* Action Buttons */}
          <Box display="flex" justifyContent="space-between" alignItems="center">
            <Box display="flex" gap={1}>
              <IconButton 
                onClick={() => openScheduleEdit(schedule)}
                size="small"
                sx={{ 
                  bgcolor: 'rgba(255, 193, 7, 0.12)',
                  color: 'warning.main',
                  border: '1px solid rgba(255, 193, 7, 0.3)',
                  borderRadius: 2,
                  width: 40,
                  height: 40,
                  '&:hover': { 
                    bgcolor: 'rgba(255, 193, 7, 0.2)',
                    transform: 'translateY(-2px)',
                    boxShadow: '0 4px 12px rgba(255, 193, 7, 0.3)'
                  },
                  transition: 'all 0.3s ease'
                }}
              >
                <Edit sx={{ fontSize: 18 }} />
              </IconButton>
              <IconButton 
                onClick={() => handleDeleteSchedule(schedule._id, scheduleDate.toLocaleDateString())}
                size="small"
                sx={{ 
                  bgcolor: 'rgba(244, 67, 54, 0.12)',
                  color: 'error.main',
                  border: '1px solid rgba(244, 67, 54, 0.3)',
                  borderRadius: 2,
                  width: 40,
                  height: 40,
                  '&:hover': { 
                    bgcolor: 'rgba(244, 67, 54, 0.2)',
                    transform: 'translateY(-2px)',
                    boxShadow: '0 4px 12px rgba(244, 67, 54, 0.3)'
                  },
                  transition: 'all 0.3s ease'
                }}
              >
                <Delete sx={{ fontSize: 18 }} />
              </IconButton>
            </Box>
            
            <Typography variant="caption" color="text.secondary" sx={{ fontStyle: 'italic' }}>
              {isToday ? 'Departing Today' : 
               isUpcoming ? `${Math.ceil((scheduleDate - today) / (1000 * 60 * 60 * 24))} days to go` :
               'Completed'}
            </Typography>
          </Box>
        </CardContent>
      </Card>
    );
  };

  if (isLoading && trains.length === 0) {
    return <LoadingSpinner message="Loading schedules..." />;
  }

  return (
    <Container maxWidth="xl" sx={{ py: 4, minHeight: '100vh' }}>
      {/* Enhanced Page Header */}
      <Box sx={{ 
        background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
        borderRadius: 4,
        p: 4,
        mb: 4,
        color: 'white',
        position: 'relative',
        overflow: 'hidden',
        '&::before': {
          content: '""',
          position: 'absolute',
          top: 0,
          right: 0,
          width: '50%',
          height: '100%',
          background: 'url("data:image/svg+xml,%3Csvg width="60" height="60" viewBox="0 0 60 60" xmlns="http://www.w3.org/2000/svg"%3E%3Cg fill="none" fill-rule="evenodd"%3E%3Cg fill="%23ffffff" fill-opacity="0.1"%3E%3Cpath d="M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z"/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")',
          opacity: 0.1
        }
      }}>
        <Box display="flex" alignItems="center" justifyContent="space-between" position="relative" zIndex={1}>
          <Box display="flex" alignItems="center">
            <Box sx={{
              background: 'linear-gradient(135deg, rgba(255, 255, 255, 0.25) 0%, rgba(255, 255, 255, 0.15) 100%)',
              borderRadius: 3,
              p: 2.5,
              mr: 3,
              border: '1px solid rgba(255, 255, 255, 0.2)',
              backdropFilter: 'blur(10px)',
              boxShadow: '0 8px 32px rgba(0, 0, 0, 0.1)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              minWidth: 72,
              minHeight: 72
            }}>
              <ScheduleIcon sx={{ fontSize: 36, color: 'white', filter: 'drop-shadow(0 2px 4px rgba(0,0,0,0.2))' }} />
            </Box>
            <Box>
              <Typography variant="h3" sx={{ fontWeight: 700, mb: 1 }}>
                Schedule Management
              </Typography>
              <Typography variant="h6" sx={{ opacity: 0.9, fontWeight: 400 }}>
                Create and manage train schedules with dynamic pricing
              </Typography>
            </Box>
          </Box>
          <Button 
            variant="contained" 
            startIcon={<Add />}
            onClick={openScheduleCreate}
            disabled={!selectedTrain}
            size="large"
            sx={{
              background: 'rgba(255, 255, 255, 0.15)',
              backdropFilter: 'blur(10px)',
              border: '1px solid rgba(255, 255, 255, 0.2)',
              color: 'white',
              py: 1.5,
              px: 3,
              borderRadius: 3,
              fontWeight: 600,
              fontSize: '1rem',
              '&:hover': {
                background: 'rgba(255, 255, 255, 0.25)',
                transform: 'translateY(-2px)',
                boxShadow: '0 8px 25px 0 rgba(0, 0, 0, 0.2)',
              },
              '&:disabled': {
                background: 'rgba(255, 255, 255, 0.1)',
                color: 'rgba(255, 255, 255, 0.5)',
                transform: 'none',
                boxShadow: 'none',
              },
              transition: 'all 0.3s ease'
            }}
          >
            Add New Schedule
          </Button>
        </Box>
      </Box>

      {error && (
        <Alert 
          severity="error" 
          sx={{ 
            mb: 3,
            borderRadius: 3,
            border: '1px solid rgba(244, 67, 54, 0.3)',
            '& .MuiAlert-message': {
              fontWeight: 500
            }
          }}
        >
          {error}
        </Alert>
      )}

      {/* Enhanced Train Selection Section */}
      <Card sx={{ 
        mb: 4, 
        background: 'linear-gradient(135deg, rgba(102, 126, 234, 0.08) 0%, rgba(118, 75, 162, 0.08) 100%)',
        border: '1px solid rgba(102, 126, 234, 0.2)',
        borderRadius: 3
      }}>
        <CardContent sx={{ p: 4 }}>
          <Box display="flex" alignItems="center" mb={3}>
            <Box sx={{
              background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
              borderRadius: 2.5,
              p: 2,
              mr: 3,
              boxShadow: '0 4px 16px rgba(102, 126, 234, 0.3)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              minWidth: 56,
              minHeight: 56
            }}>
              <TrainIcon sx={{ color: 'white', fontSize: 28, filter: 'drop-shadow(0 2px 4px rgba(0,0,0,0.2))' }} />
            </Box>
            <Box>
              <Typography variant="h5" sx={{ fontWeight: 600, color: 'text.primary' }}>
                Train Selection
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Choose a train to manage its schedules
              </Typography>
            </Box>
          </Box>
          
          {trains.length > 0 ? (
            <Box>
              <FormControl fullWidth size="medium">
                <InputLabel sx={{ fontWeight: 500 }}>Choose a train to manage schedules</InputLabel>
                <Select
                  value={selectedTrain?._id || ''}
                  label="Choose a train to manage schedules"
                  onChange={handleTrainChange}
                  sx={{
                    '& .MuiOutlinedInput-root': {
                      borderRadius: 2,
                      '&:hover': {
                        '& > fieldset': { borderColor: '#667eea' }
                      }
                    }
                  }}
                >
                  {trains.map((train) => (
                    <MenuItem key={train._id} value={train._id} sx={{ py: 2 }}>
                      <Box display="flex" alignItems="center" gap={2} width="100%">
                        <Box sx={{
                          background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                          borderRadius: 2,
                          p: 1.5,
                          minWidth: 48,
                          minHeight: 48,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          boxShadow: '0 2px 8px rgba(102, 126, 234, 0.25)'
                        }}>
                          <TrainIcon sx={{ color: 'white', fontSize: 22, filter: 'drop-shadow(0 1px 2px rgba(0,0,0,0.2))' }} />
                        </Box>
                        <Box flex={1}>
                          <Typography variant="body1" fontWeight="medium" color="text.primary">
                            {train.name}
                          </Typography>
                          <Typography variant="body2" color="text.secondary">
                            #{train.number} • {train.startStationCode} → {train.endStationCode}
                          </Typography>
                        </Box>
                        <Chip 
                          label={`${train.stops?.length || 0} stops`} 
                          size="small" 
                          color="primary" 
                          variant="outlined"
                        />
                      </Box>
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>

              {selectedTrain && (
                <Card sx={{ 
                  mt: 3, 
                  background: 'linear-gradient(135deg, rgba(76, 175, 80, 0.08) 0%, rgba(139, 195, 74, 0.08) 100%)',
                  border: '1px solid rgba(76, 175, 80, 0.2)',
                  borderRadius: 2
                }}>
                  <CardContent sx={{ p: 3 }}>
                    <Box display="flex" alignItems="center" mb={2}>
                      <Box sx={{
                        background: 'linear-gradient(135deg, #4caf50 0%, #8bc34a 100%)',
                        borderRadius: 2,
                        p: 1.5,
                        mr: 2,
                        boxShadow: '0 2px 8px rgba(76, 175, 80, 0.25)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        minWidth: 40,
                        minHeight: 40
                      }}>
                        <TrainIcon sx={{ color: 'white', fontSize: 20, filter: 'drop-shadow(0 1px 2px rgba(0,0,0,0.2))' }} />
                      </Box>
                      <Typography variant="h6" sx={{ fontWeight: 600, color: 'success.main' }}>
                        Selected Train Details
                      </Typography>
                    </Box>
                    <Grid container spacing={3}>
                      <Grid item xs={12} sm={6}>
                        <Box sx={{ display: 'flex', alignItems: 'center', mb: 1.5 }}>
                          <Typography variant="body2" color="text.secondary" sx={{ minWidth: 80 }}>
                            Name:
                          </Typography>
                          <Typography variant="body1" fontWeight="medium">
                            {selectedTrain.name}
                          </Typography>
                        </Box>
                        <Box sx={{ display: 'flex', alignItems: 'center', mb: 1.5 }}>
                          <Typography variant="body2" color="text.secondary" sx={{ minWidth: 80 }}>
                            Number:
                          </Typography>
                          <Chip label={`#${selectedTrain.number}`} size="small" color="primary" />
                        </Box>
                      </Grid>
                      <Grid item xs={12} sm={6}>
                        <Box sx={{ display: 'flex', alignItems: 'center', mb: 1.5 }}>
                          <Typography variant="body2" color="text.secondary" sx={{ minWidth: 80 }}>
                            Route:
                          </Typography>
                          <Typography variant="body1" fontWeight="medium">
                            {selectedTrain.startStationCode} → {selectedTrain.endStationCode}
                          </Typography>
                        </Box>
                        <Box sx={{ display: 'flex', alignItems: 'center', mb: 1.5 }}>
                          <Typography variant="body2" color="text.secondary" sx={{ minWidth: 80 }}>
                            Stops:
                          </Typography>
                          <Chip 
                            label={`${selectedTrain.stops?.length || 0} stations`} 
                            size="small" 
                            color="success" 
                          />
                        </Box>
                      </Grid>
                    </Grid>
                  </CardContent>
                </Card>
              )}
            </Box>
          ) : (
            <Box textAlign="center" py={6}>
              <Box sx={{
                background: 'linear-gradient(135deg, rgba(244, 67, 54, 0.15) 0%, rgba(233, 30, 99, 0.15) 100%)',
                borderRadius: 3,
                width: 80,
                height: 80,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                margin: '0 auto',
                mb: 3,
                border: '2px solid rgba(244, 67, 54, 0.2)',
                boxShadow: '0 4px 16px rgba(244, 67, 54, 0.2)'
              }}>
                <TrainIcon sx={{ fontSize: 36, color: 'error.main', filter: 'drop-shadow(0 2px 4px rgba(0,0,0,0.1))' }} />
              </Box>
              <Typography variant="h6" color="text.secondary" gutterBottom sx={{ fontWeight: 600 }}>
                No Trains Available
              </Typography>
              <Typography variant="body2" color="text.secondary" mb={3}>
                You need to add trains first before creating schedules
              </Typography>
              <Button 
                variant="contained" 
                startIcon={<Add />}
                sx={{
                  background: 'linear-gradient(135deg, #ff5722 0%, #e91e63 100%)',
                  '&:hover': {
                    background: 'linear-gradient(135deg, #e64a19 0%, #c2185b 100%)',
                  }
                }}
                onClick={() => window.location.href = '/trains'}
              >
                Add Your First Train
              </Button>
            </Box>
          )}
        </CardContent>
      </Card>

      {/* Enhanced Schedules Display Section */}
      {selectedTrain ? (
        <Card sx={{ 
          background: 'linear-gradient(135deg, rgba(255, 255, 255, 0.95) 0%, rgba(248, 249, 250, 0.95) 100%)',
          border: '1px solid rgba(0, 0, 0, 0.08)',
          borderRadius: 3,
          boxShadow: '0 4px 20px 0 rgba(31, 38, 135, 0.15)'
        }}>
          <CardContent sx={{ p: 4 }}>
            <Box display="flex" alignItems="center" justifyContent="space-between" mb={4}>
              <Box display="flex" alignItems="center">
                <Box sx={{
                  background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                  borderRadius: 2.5,
                  p: 2,
                  mr: 3,
                  boxShadow: '0 4px 16px rgba(102, 126, 234, 0.3)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  minWidth: 56,
                  minHeight: 56
                }}>
                  <ScheduleIcon sx={{ color: 'white', fontSize: 28, filter: 'drop-shadow(0 2px 4px rgba(0,0,0,0.2))' }} />
                </Box>
                <Box>
                  <Typography variant="h5" sx={{ fontWeight: 600, color: 'text.primary' }}>
                    Schedules for {selectedTrain.name}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Manage and track all schedules for this train
                  </Typography>
                </Box>
              </Box>
              <Chip 
                label={`${schedules.length} Schedule${schedules.length !== 1 ? 's' : ''}`} 
                color="primary" 
                sx={{ 
                  fontWeight: 600,
                  px: 2
                }}
              />
            </Box>
            
            {schedules.length === 0 ? (
              <Box textAlign="center" py={8}>
                <Box sx={{
                  background: 'linear-gradient(135deg, rgba(156, 39, 176, 0.15) 0%, rgba(103, 58, 183, 0.15) 100%)',
                  borderRadius: 3,
                  width: 100,
                  height: 100,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  margin: '0 auto',
                  mb: 3,
                  border: '2px solid rgba(156, 39, 176, 0.2)',
                  boxShadow: '0 4px 16px rgba(156, 39, 176, 0.2)'
                }}>
                  <ScheduleIcon sx={{ fontSize: 48, color: 'primary.main', filter: 'drop-shadow(0 2px 4px rgba(0,0,0,0.1))' }} />
                </Box>
                <Typography variant="h5" color="text.secondary" gutterBottom sx={{ fontWeight: 600 }}>
                  No Schedules Yet
                </Typography>
                <Typography variant="body1" color="text.secondary" mb={4} sx={{ maxWidth: 400, mx: 'auto' }}>
                  Create your first schedule for <strong>{selectedTrain.name}</strong> to start managing passenger bookings and train operations.
                </Typography>
                <Button 
                  variant="contained" 
                  startIcon={<Add />}
                  onClick={openScheduleCreate}
                  size="large"
                  sx={{
                    background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                    py: 1.5,
                    px: 4,
                    borderRadius: 3,
                    fontSize: '1rem',
                    fontWeight: 600,
                    '&:hover': {
                      background: 'linear-gradient(135deg, #5a6fd8 0%, #6a4190 100%)',
                      transform: 'translateY(-2px)',
                      boxShadow: '0 6px 25px 0 rgba(102, 126, 234, 0.4)',
                    },
                    transition: 'all 0.3s ease'
                  }}
                >
                  Create First Schedule
                </Button>
              </Box>
            ) : (
              <Box>
                <Grid container spacing={3}>
                  {schedules.map(schedule => (
                    <Grid item xs={12} sm={6} md={4} key={schedule._id}>
                      <ScheduleCard schedule={schedule} />
                    </Grid>
                  ))}
                </Grid>
              </Box>
            )}
          </CardContent>
        </Card>
      ) : (
        <Card sx={{ 
          background: 'linear-gradient(135deg, rgba(158, 158, 158, 0.05) 0%, rgba(189, 189, 189, 0.05) 100%)',
          border: '2px dashed rgba(158, 158, 158, 0.3)',
          borderRadius: 3
        }}>
          <CardContent sx={{ p: 8, textAlign: 'center' }}>
            <Box sx={{
              background: 'linear-gradient(135deg, rgba(158, 158, 158, 0.15) 0%, rgba(189, 189, 189, 0.15) 100%)',
              borderRadius: 3,
              width: 120,
              height: 120,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              margin: '0 auto',
              mb: 4,
              border: '2px solid rgba(158, 158, 158, 0.2)',
              boxShadow: '0 4px 16px rgba(158, 158, 158, 0.15)'
            }}>
              <TrainIcon sx={{ fontSize: 56, color: 'text.secondary', filter: 'drop-shadow(0 2px 4px rgba(0,0,0,0.1))' }} />
            </Box>
            <Typography variant="h4" color="text.secondary" gutterBottom sx={{ fontWeight: 600 }}>
              Ready to Manage Schedules?
            </Typography>
            <Typography variant="h6" color="text.secondary" mb={3}>
              Select a train above to view and manage its schedules
            </Typography>
            <Typography variant="body1" color="text.secondary" sx={{ maxWidth: 500, mx: 'auto', lineHeight: 1.6 }}>
              Choose from your available trains to create, edit, and manage schedules. 
              You can set pricing, manage seat availability, and track all upcoming departures.
            </Typography>
          </CardContent>
        </Card>
      )}

      {/* Enhanced Schedule Form Modal */}
      <Dialog 
        open={isScheduleModalOpen} 
        onClose={() => setIsScheduleModalOpen(false)}
        maxWidth="lg"
        fullWidth
        PaperProps={{
          sx: {
            borderRadius: 4,
            background: 'linear-gradient(135deg, rgba(255, 255, 255, 0.95) 0%, rgba(255, 255, 255, 0.9) 100%)',
            backdropFilter: 'blur(20px)',
            border: '1px solid rgba(102, 126, 234, 0.2)',
            boxShadow: '0 24px 48px 0 rgba(31, 38, 135, 0.3)',
          }
        }}
        BackdropProps={{
          sx: {
            background: 'linear-gradient(135deg, rgba(102, 126, 234, 0.3) 0%, rgba(118, 75, 162, 0.3) 100%)',
            backdropFilter: 'blur(8px)'
          }
        }}
      >
        <DialogTitle sx={{ 
          background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
          color: 'white',
          fontWeight: 700,
          fontSize: '1.5rem',
          px: 3,
          py: 2,
          position: 'relative',
          '&::after': {
            content: '""',
            position: 'absolute',
            bottom: 0,
            left: 0,
            width: '100%',
            height: 1,
            background: 'linear-gradient(90deg, transparent 0%, rgba(255, 255, 255, 0.3) 50%, transparent 100%)'
          }
        }}>
          {editingSchedule ? '✏️ Edit Schedule' : '➕ Create New Schedule'}
        </DialogTitle>
        <DialogContent sx={{ p: 3, pt: 6, minHeight: 500, mt: 2 }}>
          <ScheduleFormComponent
            train={selectedTrain}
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

      {/* Enhanced Delete Confirmation Dialog */}
      <Dialog
        open={deleteDialog.open}
        onClose={() => setDeleteDialog({ open: false, type: '', id: null, name: '' })}
        PaperProps={{
          sx: {
            borderRadius: 3,
            border: '2px solid rgba(244, 67, 54, 0.2)',
            background: 'linear-gradient(135deg, rgba(255, 255, 255, 0.95) 0%, rgba(255, 248, 248, 0.95) 100%)'
          }
        }}
      >
        <Box sx={{ p: 4, textAlign: 'center' }}>
          <Box sx={{
            background: 'linear-gradient(135deg, rgba(244, 67, 54, 0.15) 0%, rgba(233, 30, 99, 0.15) 100%)',
            borderRadius: 3,
            width: 80,
            height: 80,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            margin: '0 auto',
            mb: 3,
            border: '2px solid rgba(244, 67, 54, 0.2)',
            boxShadow: '0 4px 16px rgba(244, 67, 54, 0.2)'
          }}>
            <Delete sx={{ fontSize: 36, color: 'error.main', filter: 'drop-shadow(0 2px 4px rgba(0,0,0,0.1))' }} />
          </Box>
          <Typography variant="h5" gutterBottom sx={{ fontWeight: 600, color: 'error.main' }}>
            Delete Schedule
          </Typography>
          <Typography variant="body1" color="text.secondary" sx={{ mb: 4 }}>
            Are you sure you want to delete "<strong>{deleteDialog.name}</strong>"? <br />
            This action cannot be undone.
          </Typography>
          <Box display="flex" justifyContent="center" gap={2}>
            <Button 
              variant="outlined" 
              onClick={() => setDeleteDialog({ open: false, type: '', id: null, name: '' })}
              sx={{ 
                borderRadius: 2,
                px: 3,
                py: 1
              }}
            >
              Cancel
            </Button>
            <Button 
              variant="contained" 
              color="error"
              onClick={confirmDeleteSchedule}
              sx={{ 
                borderRadius: 2,
                px: 3,
                py: 1,
                background: 'linear-gradient(135deg, #f44336 0%, #e91e63 100%)',
                '&:hover': {
                  background: 'linear-gradient(135deg, #e53935 0%, #d81b60 100%)',
                }
              }}
            >
              Delete
            </Button>
          </Box>
        </Box>
      </Dialog>
    </Container>
  );
};

export default SchedulesPage;
