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
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  Paper,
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
import PageHeader from '../components/common/PageHeader';
import ConfirmDialog from '../components/common/ConfirmDialog';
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
      <Box component="form" onSubmit={handleSubmit}>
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

  // Schedule Card Component
  const ScheduleCard = ({ schedule }) => (
    <Card 
      sx={{ 
        mb: 2,
        background: 'linear-gradient(135deg, rgba(102, 126, 234, 0.1) 0%, rgba(118, 75, 162, 0.1) 100%)',
        border: '1px solid rgba(102, 126, 234, 0.2)',
        transition: 'transform 0.2s ease-in-out',
        '&:hover': {
          transform: 'translateY(-2px)',
          boxShadow: '0 4px 16px 0 rgba(31, 38, 135, 0.2)',
        }
      }}
    >
      <CardContent>
        <Box display="flex" alignItems="center" justifyContent="space-between">
          <Box display="flex" alignItems="center">
            <CalendarToday color="primary" sx={{ mr: 2 }} />
            <Box>
              <Typography variant="h6">
                {new Date(schedule.date).toLocaleDateString('en-US', {
                  year: 'numeric', 
                  month: 'long', 
                  day: 'numeric', 
                  timeZone: 'UTC'
                })}
              </Typography>
              <Chip 
                label={schedule.status} 
                size="small"
                color={schedule.status === 'active' ? 'success' : 'error'}
                sx={{ mt: 0.5 }}
              />
            </Box>
          </Box>
          <Box>
            <IconButton 
              onClick={() => openScheduleEdit(schedule)}
              sx={{ 
                color: 'warning.main',
                bgcolor: 'rgba(255, 193, 7, 0.1)',
                mr: 1,
                '&:hover': { bgcolor: 'rgba(255, 193, 7, 0.2)' }
              }}
            >
              <Edit />
            </IconButton>
            <IconButton 
              onClick={() => handleDeleteSchedule(schedule._id, new Date(schedule.date).toLocaleDateString())}
              sx={{ 
                color: 'error.main',
                bgcolor: 'rgba(244, 67, 54, 0.1)',
                '&:hover': { bgcolor: 'rgba(244, 67, 54, 0.2)' }
              }}
            >
              <Delete />
            </IconButton>
          </Box>
        </Box>
      </CardContent>
    </Card>
  );

  if (isLoading && trains.length === 0) {
    return <LoadingSpinner message="Loading schedules..." />;
  }

  return (
    <Container maxWidth="xl" sx={{ py: 4 }}>
      <PageHeader
        title="Schedule Management"
        subtitle="Manage your train schedules"
        actions={
          <Button 
            variant="contained" 
            startIcon={<Add />}
            onClick={openScheduleCreate}
            disabled={!selectedTrain}
            sx={{
              background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
              '&:hover': {
                background: 'linear-gradient(135deg, #5a6fd8 0%, #6a4190 100%)',
              },
              '&:disabled': {
                background: 'rgba(0, 0, 0, 0.12)',
              }
            }}
          >
            Add New Schedule
          </Button>
        }
      />

      {error && (
        <Alert severity="error" sx={{ mb: 3 }}>
          {error}
        </Alert>
      )}

      <Grid container spacing={3}>
        {/* Train Selection */}
        <Grid item xs={12} md={4}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Select Train
              </Typography>
              
              {trains.length > 0 ? (
                <FormControl fullWidth>
                  <InputLabel>Choose a train</InputLabel>
                  <Select
                    value={selectedTrain?._id || ''}
                    label="Choose a train"
                    onChange={handleTrainChange}
                  >
                    {trains.map((train) => (
                      <MenuItem key={train._id} value={train._id}>
                        <Box display="flex" alignItems="center" gap={1}>
                          <TrainIcon color="primary" />
                          <Box>
                            <Typography variant="body2" fontWeight="medium">
                              {train.name} (#{train.number})
                            </Typography>
                            <Typography variant="caption" color="text.secondary">
                              {train.startStationCode} → {train.endStationCode}
                            </Typography>
                          </Box>
                        </Box>
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
              ) : (
                <Typography variant="body2" color="text.secondary">
                  No trains available. Add trains first.
                </Typography>
              )}

              {selectedTrain && (
                <Box sx={{ mt: 2, p: 2, bgcolor: 'grey.50', borderRadius: 1 }}>
                  <Typography variant="subtitle2" gutterBottom>
                    Selected Train Details:
                  </Typography>
                  <Typography variant="body2">
                    <strong>Name:</strong> {selectedTrain.name}
                  </Typography>
                  <Typography variant="body2">
                    <strong>Number:</strong> #{selectedTrain.number}
                  </Typography>
                  <Typography variant="body2">
                    <strong>Route:</strong> {selectedTrain.startStationCode} → {selectedTrain.endStationCode}
                  </Typography>
                  <Typography variant="body2">
                    <strong>Stops:</strong> {selectedTrain.stops?.length || 0}
                  </Typography>
                </Box>
              )}
            </CardContent>
          </Card>
        </Grid>

        {/* Schedules List */}
        <Grid item xs={12} md={8}>
          {selectedTrain ? (
            <Paper sx={{ p: 3 }}>
              <Typography variant="h5" gutterBottom sx={{ fontWeight: 600 }}>
                Schedules for {selectedTrain.name}
              </Typography>
              {schedules.length === 0 ? (
                <Box textAlign="center" py={4}>
                  <ScheduleIcon sx={{ fontSize: 64, color: 'text.secondary', mb: 2 }} />
                  <Typography variant="h6" color="text.secondary" gutterBottom>
                    No schedules found
                  </Typography>
                  <Typography variant="body2" color="text.secondary" mb={3}>
                    Add a schedule for this train to get started
                  </Typography>
                  <Button 
                    variant="contained" 
                    startIcon={<Add />}
                    onClick={openScheduleCreate}
                    color="success"
                  >
                    Add First Schedule
                  </Button>
                </Box>
              ) : (
                <Box>
                  {schedules.map(schedule => (
                    <ScheduleCard key={schedule._id} schedule={schedule} />
                  ))}
                </Box>
              )}
            </Paper>
          ) : (
            <Paper sx={{ p: 4, textAlign: 'center' }}>
              <TrainIcon sx={{ fontSize: 64, color: 'text.secondary', mb: 2 }} />
              <Typography variant="h6" color="text.secondary" gutterBottom>
                Select a train to view schedules
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Choose a train from the dropdown to manage its schedules.
              </Typography>
            </Paper>
          )}
        </Grid>
      </Grid>

      {/* Schedule Form Modal */}
      <Dialog 
        open={isScheduleModalOpen} 
        onClose={() => setIsScheduleModalOpen(false)}
        maxWidth="lg"
        fullWidth
        PaperProps={{
          sx: {
            background: 'linear-gradient(135deg, rgba(255, 255, 255, 0.95) 0%, rgba(255, 255, 255, 0.9) 100%)',
            backdropFilter: 'blur(20px)',
          }
        }}
      >
        <DialogTitle sx={{ 
          background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
          color: 'white',
          fontWeight: 600
        }}>
          {editingSchedule ? 'Edit Schedule' : 'Add New Schedule'}
        </DialogTitle>
        <DialogContent sx={{ p: 3 }}>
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

      {/* Delete Confirmation Dialog */}
      <ConfirmDialog
        open={deleteDialog.open}
        onClose={() => setDeleteDialog({ open: false, type: '', id: null, name: '' })}
        onConfirm={confirmDeleteSchedule}
        title="Delete Schedule"
        message={`Are you sure you want to delete "${deleteDialog.name}"? This action cannot be undone.`}
        confirmText="Delete"
        confirmColor="error"
      />
    </Container>
  );
};

export default SchedulesPage;
