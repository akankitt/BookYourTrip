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
  Fab,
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
  deleteSchedule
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
      toast.error('Failed to save schedule');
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

    // Generate legs array based on train stops and coaches
    const generateLegs = (train) => {
      if (!train?.stops || !train?.coaches || train.stops.length < 2) {
        return [];
      }

      const numberOfLegs = train.stops.length - 1;
      
      const legs = [];
      for (let i = 0; i < numberOfLegs; i++) {
        const detailsByCoach = train.coaches.map(coach => ({
          coachId: coach.coachId,
          seatsLeft: coach.totalSeats, // Initially all seats are available
          totalSeats: coach.totalSeats,
          price: 100 // Default price, can be customized later
        }));
        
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
      
      onSave(formData);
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
              <Card sx={{ mt: 2, p: 2, bgcolor: 'success.50' }}>
                <Typography variant="h6" gutterBottom color="success.main">
                  ✅ Schedule Legs Generated
                </Typography>
                <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
                  {formData.legs.length} leg{formData.legs.length !== 1 ? 's' : ''} created for {train.stops?.length - 1} route segment{train.stops?.length - 1 !== 1 ? 's' : ''}
                </Typography>
                <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                  Each leg has pricing for {train.coaches?.length} coach{train.coaches?.length !== 1 ? 'es' : ''}
                </Typography>
                
                {/* Enhanced Explanation of legs */}
                <Box sx={{ p: 2, bgcolor: 'rgba(25, 118, 210, 0.1)', borderRadius: 1, mb: 2 }}>
                  <Typography variant="subtitle2" color="primary" gutterBottom>
                    💡 Understanding "Legs" in Train Schedules
                  </Typography>
                  <Typography variant="body2" color="text.secondary" sx={{ fontSize: '0.875rem', mb: 1.5 }}>
                    <strong>Legs</strong> are individual segments of your train's journey between consecutive stops. 
                    {train.stops?.length === 2 
                      ? ` Since your train goes directly from ${train.startStationCode} to ${train.endStationCode}, there's 1 leg (direct route).`
                      : ` Your train has ${train.stops?.length} stops, creating ${train.stops?.length - 1} legs between them.`
                    }
                  </Typography>
                  
                  <Box sx={{ bgcolor: 'rgba(255,255,255,0.7)', p: 1.5, borderRadius: 1, mb: 1.5 }}>
                    <Typography variant="caption" color="text.secondary" display="block" gutterBottom>
                      <strong>Example:</strong> If a train goes A → B → C → D
                    </Typography>
                    <Typography variant="caption" color="text.secondary" display="block">
                      • <strong>Leg 1:</strong> A to B &nbsp;&nbsp;&nbsp; • <strong>Leg 2:</strong> B to C &nbsp;&nbsp;&nbsp; • <strong>Leg 3:</strong> C to D
                    </Typography>
                  </Box>
                  
                  <Typography variant="body2" color="text.secondary" sx={{ fontSize: '0.875rem' }}>
                    Each leg can have different pricing for different coach types. Passengers can book tickets for:
                  </Typography>
                  <Box sx={{ ml: 2, mt: 0.5 }}>
                    <Typography variant="body2" color="text.secondary" sx={{ fontSize: '0.8rem' }}>
                      • Individual legs (partial journey: e.g., just Leg 1)
                    </Typography>
                    <Typography variant="body2" color="text.secondary" sx={{ fontSize: '0.8rem' }}>
                      • Multiple consecutive legs (e.g., Leg 1 + Leg 2)
                    </Typography>
                    <Typography variant="body2" color="text.secondary" sx={{ fontSize: '0.8rem' }}>
                      • Full journey (all legs)
                    </Typography>
                  </Box>
                </Box>

                {/* Enhanced Route visualization */}
                <Box sx={{ mb: 2 }}>
                  <Typography variant="subtitle2" gutterBottom color="primary">
                    🚂 Your Train Route Breakdown:
                  </Typography>
                  
                  {/* Direct route (1 leg) */}
                  {train.stops?.length === 2 ? (
                    <Box sx={{ 
                      display: 'flex', 
                      alignItems: 'center', 
                      justifyContent: 'center',
                      gap: 2,
                      p: 2,
                      bgcolor: 'rgba(76, 175, 80, 0.1)',
                      borderRadius: 1
                    }}>
                      <Chip 
                        label={`${train.stops[0].stationCode}`} 
                        size="medium" 
                        color="primary"
                        variant="filled"
                      />
                      <Box sx={{ 
                        display: 'flex', 
                        alignItems: 'center', 
                        color: 'success.main',
                        fontWeight: 'bold',
                        fontSize: '1rem'
                      }}>
                        ────→
                        <Chip 
                          label="LEG 1" 
                          size="small" 
                          color="success"
                          sx={{ mx: 1, fontSize: '0.7rem' }}
                        />
                        ────→
                      </Box>
                      <Chip 
                        label={`${train.stops[1].stationCode}`} 
                        size="medium" 
                        color="primary"
                        variant="filled"
                      />
                    </Box>
                  ) : (
                    /* Multi-stop route (multiple legs) */
                    <Box sx={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 1 }}>
                      {train.stops?.map((stop, index) => (
                        <React.Fragment key={index}>
                          <Chip 
                            label={`${stop.stationCode}`} 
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
                  )}
                  
                  {/* Summary info */}
                  <Typography variant="body2" color="text.secondary" sx={{ mt: 1, textAlign: 'center' }}>
                    {formData.legs.length} leg{formData.legs.length !== 1 ? 's' : ''} × {train.coaches?.length} coach type{train.coaches?.length !== 1 ? 's' : ''} = {formData.legs.length * (train.coaches?.length || 0)} pricing entries
                  </Typography>
                </Box>

                {/* Leg details summary */}
                <Typography variant="subtitle2" gutterBottom>
                  Pricing Configuration:
                </Typography>
                {formData.legs.map((leg, legIndex) => (
                  <Box key={legIndex} sx={{ mb: 1, p: 1, bgcolor: 'rgba(76, 175, 80, 0.1)', borderRadius: 1 }}>
                    <Typography variant="body2" fontWeight="medium">
                      Leg {legIndex + 1}: {train.stops?.[legIndex]?.stationCode} → {train.stops?.[legIndex + 1]?.stationCode}
                    </Typography>
                    <Box sx={{ ml: 2, mt: 0.5 }}>
                      {leg.detailsByCoach.map((coach, coachIndex) => (
                        <Typography key={coachIndex} variant="caption" display="block" color="text.secondary">
                          Coach {coach.coachId}: ₹{coach.price} per seat ({coach.seatsLeft}/{coach.totalSeats} seats available)
                        </Typography>
                      ))}
                    </Box>
                  </Box>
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

      {/* Floating Action Button */}
      {selectedTrain && (
        <Fab 
          color="primary" 
          sx={{ 
            position: 'fixed', 
            bottom: 16, 
            right: 16,
            background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
          }}
          onClick={openScheduleCreate}
        >
          <Add />
        </Fab>
      )}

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
