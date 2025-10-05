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
  Fab,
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
  Visibility,
  PlayArrow,
  Stop
} from '@mui/icons-material';
import { useAuth } from '../context/AuthContext';
import { 
  getProviderTrains, 
  createTrain, 
  updateTrain, 
  deleteTrain, 
  createSchedule, 
  getSchedulesForTrain, 
  updateSchedule, 
  deleteSchedule 
} from '../services/apiClient';
import PageHeader from '../components/common/PageHeader';
import DashboardStats from '../components/dashboard/DashboardStats';
import QuickActions from '../components/dashboard/QuickActions';
import RecentActivity from '../components/dashboard/RecentActivity';
import LoadingSpinner from '../components/common/LoadingSpinner';
import ConfirmDialog from '../components/common/ConfirmDialog';
import toast from 'react-hot-toast';

const DashboardPage = () => {
  const { user } = useAuth();
  const [trains, setTrains] = useState([]);
  const [schedules, setSchedules] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  
  // Modal states for train and schedule management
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
      setTrains(data);
    } catch (err) {
      setError('Failed to fetch trains.');
      toast.error('Failed to load trains');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchTrains();
  }, []);

  // --- TRAIN CRUD Handlers ---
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
      setSchedules([]);
      return;
    }
    setViewingSchedulesFor(train);
    setIsLoading(true);
    setError(null);
    try {
      const data = await getSchedulesForTrain(train._id);
      setSchedules(data);
    } catch (err) {
      setError('Failed to fetch schedules.');
      toast.error('Failed to load schedules');
    } finally {
      setIsLoading(false);
    }
  };
  
  // Schedule CRUD handlers
  const handleSaveSchedule = async (scheduleData) => {
    setIsLoading(true);
    setError(null);
    try {
      if (editingSchedule) {
        await updateSchedule(editingSchedule._id, scheduleData);
        toast.success('Schedule updated successfully!');
      } else {
        await createSchedule(scheduleData);
        toast.success('Schedule created successfully!');
      }
      setIsScheduleModalOpen(false);
      setEditingSchedule(null);
      if (viewingSchedulesFor) {
        handleViewSchedules(viewingSchedulesFor); // Refresh schedules
      }
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to save schedule.');
      toast.error(err.response?.data?.error || 'Failed to save schedule.');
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
      if (viewingSchedulesFor) {
        handleViewSchedules(viewingSchedulesFor); // Refresh schedules
      }
      setDeleteDialog({ open: false, type: '', id: null, name: '' });
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to delete schedule.');
    } finally {
      setIsLoading(false);
    }
  };

  // Modal handlers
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

  // Train Card Component
  const TrainCard = ({ train }) => (
    <Card 
      sx={{ 
        background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
        color: 'white',
        transition: 'transform 0.2s ease-in-out',
        '&:hover': {
          transform: 'translateY(-4px)',
          boxShadow: '0 8px 32px 0 rgba(31, 38, 135, 0.37)',
        }
      }}
    >
      <CardContent>
        <Box display="flex" alignItems="center" mb={2}>
          <TrainIcon sx={{ mr: 1, fontSize: 28 }} />
          <Typography variant="h6" component="div">
            {train.name}
          </Typography>
          <Chip 
            label={`#${train.number}`} 
            size="small" 
            sx={{ 
              ml: 'auto', 
              bgcolor: 'rgba(255,255,255,0.2)', 
              color: 'white' 
            }} 
          />
        </Box>
        <Typography variant="body2" sx={{ mb: 1, opacity: 0.9 }}>
          Route: {train.startStationCode} → {train.endStationCode}
        </Typography>
        <Typography variant="body2" sx={{ opacity: 0.8 }}>
          Stops: {train.stops?.length || 0}
        </Typography>
      </CardContent>
      <CardActions sx={{ justifyContent: 'space-between', px: 2, pb: 2 }}>
        <Button 
          size="small" 
          startIcon={<Visibility />}
          onClick={() => handleViewSchedules(train)}
          sx={{ 
            color: 'white', 
            bgcolor: 'rgba(255,255,255,0.1)',
            '&:hover': { bgcolor: 'rgba(255,255,255,0.2)' }
          }}
        >
          {viewingSchedulesFor?._id === train._id ? 'Hide' : 'View'} Schedules
        </Button>
        <Box>
          <IconButton 
            size="small" 
            onClick={() => openScheduleCreate(train)}
            sx={{ 
              color: 'white', 
              bgcolor: 'rgba(76, 175, 80, 0.8)',
              mr: 1,
              '&:hover': { bgcolor: 'rgba(76, 175, 80, 1)' }
            }}
          >
            <Add />
          </IconButton>
          <IconButton 
            size="small" 
            onClick={() => openTrainEdit(train)}
            sx={{ 
              color: 'white', 
              bgcolor: 'rgba(255, 193, 7, 0.8)',
              mr: 1,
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
              bgcolor: 'rgba(244, 67, 54, 0.8)',
              '&:hover': { bgcolor: 'rgba(244, 67, 54, 1)' }
            }}
          >
            <Delete />
          </IconButton>
        </Box>
      </CardActions>
    </Card>
  );

  // Schedule Card Component
  const ScheduleCard = ({ schedule }) => (
    <Card sx={{ mb: 2 }}>
      <CardContent>
        <Box display="flex" alignItems="center" justifyContent="space-between">
          <Box display="flex" alignItems="center">
            <ScheduleIcon color="primary" sx={{ mr: 2 }} />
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
              color="warning"
            >
              <Edit />
            </IconButton>
            <IconButton 
              onClick={() => handleDeleteSchedule(schedule._id, new Date(schedule.date).toLocaleDateString())}
              color="error"
            >
              <Delete />
            </IconButton>
          </Box>
        </Box>
      </CardContent>
    </Card>
  );

  // Train Form Component
  const TrainFormComponent = ({ editingTrain, onSave, onClose }) => {
    const [formData, setFormData] = useState({
      name: '',
      number: '',
      startStationCode: '',
      endStationCode: '',
      stops: [{ index: 0, code: '', departureTime: '' }, { index: 1, code: '', arrivalTime: '' }],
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
        stops: [...prev.stops, { index: prev.stops.length, code: '', arrivalTime: '', departureTime: '' }]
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
      onSave(formData);
    };

    return (
      <Box component="form" onSubmit={handleSubmit}>
        <Grid container spacing={3}>
          <Grid item xs={12} md={6}>
            <TextField
              fullWidth
              label="Train Name"
              name="name"
              value={formData.name}
              onChange={handleChange}
              required
              sx={{ mb: 2 }}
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
              sx={{ mb: 2 }}
            />
          </Grid>
          <Grid item xs={12} md={6}>
            <TextField
              fullWidth
              label="Start Station Code"
              name="startStationCode"
              value={formData.startStationCode}
              onChange={handleChange}
              required
              sx={{ mb: 2 }}
            />
          </Grid>
          <Grid item xs={12} md={6}>
            <TextField
              fullWidth
              label="End Station Code"
              name="endStationCode"
              value={formData.endStationCode}
              onChange={handleChange}
              required
              sx={{ mb: 2 }}
            />
          </Grid>
        </Grid>

        <Typography variant="h6" sx={{ mt: 3, mb: 2, fontWeight: 600 }}>
          Stops
        </Typography>
        {formData.stops.map((stop, index) => (
          <Card key={index} sx={{ mb: 2, p: 2 }}>
            <Grid container spacing={2}>
              <Grid item xs={12} md={4}>
                <TextField
                  fullWidth
                  label="Station Code"
                  name="code"
                  value={stop.code}
                  onChange={(e) => handleStopChange(index, e)}
                  required
                />
              </Grid>
              <Grid item xs={12} md={4}>
                <TextField
                  fullWidth
                  label="Arrival Time"
                  name="arrivalTime"
                  type="time"
                  value={stop.arrivalTime}
                  onChange={(e) => handleStopChange(index, e)}
                  InputLabelProps={{ shrink: true }}
                />
              </Grid>
              <Grid item xs={12} md={4}>
                <TextField
                  fullWidth
                  label="Departure Time"
                  name="departureTime"
                  type="time"
                  value={stop.departureTime}
                  onChange={(e) => handleStopChange(index, e)}
                  InputLabelProps={{ shrink: true }}
                />
              </Grid>
            </Grid>
          </Card>
        ))}
        <Button 
          variant="outlined" 
          onClick={addStop}
          startIcon={<Add />}
          sx={{ mb: 3 }}
        >
          Add Stop
        </Button>

        <Typography variant="h6" sx={{ mt: 3, mb: 2, fontWeight: 600 }}>
          Coaches
        </Typography>
        {formData.coaches.map((coach, index) => (
          <Card key={index} sx={{ mb: 2, p: 2 }}>
            <Grid container spacing={2}>
              <Grid item xs={12} md={4}>
                <TextField
                  fullWidth
                  label="Coach ID"
                  name="coachId"
                  value={coach.coachId}
                  onChange={(e) => handleCoachChange(index, e)}
                  required
                />
              </Grid>
              <Grid item xs={12} md={4}>
                <TextField
                  fullWidth
                  label="Coach Type"
                  name="type"
                  value={coach.type}
                  onChange={(e) => handleCoachChange(index, e)}
                  required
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
                  required
                />
              </Grid>
            </Grid>
          </Card>
        ))}
        <Button 
          variant="outlined" 
          onClick={addCoach}
          startIcon={<Add />}
          sx={{ mb: 3 }}
        >
          Add Coach
        </Button>

        <Box display="flex" justifyContent="flex-end" gap={2}>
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
            {editingTrain ? 'Update Train' : 'Create Train'}
          </Button>
        </Box>
      </Box>
    );
  };

  // Schedule Form Component
  const ScheduleFormComponent = ({ train, editingSchedule, onSave, onClose }) => {
    const [formData, setFormData] = useState({
      trainId: train?._id || '',
      date: '',
      status: 'active',
      legs: []
    });

    useEffect(() => {
      if (editingSchedule) {
        setFormData({
          ...editingSchedule,
          date: editingSchedule.date ? new Date(editingSchedule.date).toISOString().split('T')[0] : ''
        });
      } else if (train) {
        setFormData(prev => ({ ...prev, trainId: train._id }));
      }
    }, [editingSchedule, train]);

    const handleChange = (e) => {
      const { name, value } = e.target;
      setFormData(prev => ({ ...prev, [name]: value }));
    };

    const handleSubmit = (e) => {
      e.preventDefault();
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
          </Card>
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

  if (isLoading && trains.length === 0) {
    return <LoadingSpinner message="Loading dashboard..." />;
  }

  return (
    <Container maxWidth="xl" sx={{ py: 4 }}>
      <PageHeader
        title={`Welcome back, ${user?.name || 'Provider'}!`}
        subtitle="Manage your trains and schedules from your dashboard"
        actions={
          <Button 
            variant="contained" 
            startIcon={<Add />}
            onClick={openTrainCreate}
            sx={{
              background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
              '&:hover': {
                background: 'linear-gradient(135deg, #5a6fd8 0%, #6a4190 100%)',
              }
            }}
          >
            Add New Train
          </Button>
        }
      />

      {error && (
        <Alert severity="error" sx={{ mb: 3 }}>
          {error}
        </Alert>
      )}

      <Grid container spacing={3}>
        {/* Stats Overview */}
        <Grid item xs={12}>
          <DashboardStats trains={trains} schedules={schedules} />
        </Grid>

        {/* Quick Actions & Recent Activity */}
        <Grid item xs={12} md={4}>
          <QuickActions onCreateTrain={openTrainCreate} />
        </Grid>
        
        <Grid item xs={12} md={8}>
          <RecentActivity trains={trains} schedules={schedules} />
        </Grid>

        {/* Train Management Section */}
        <Grid item xs={12}>
          <Paper 
            sx={{ 
              p: 3, 
              background: 'linear-gradient(135deg, rgba(102, 126, 234, 0.1) 0%, rgba(118, 75, 162, 0.1) 100%)',
              border: '1px solid rgba(102, 126, 234, 0.2)'
            }}
          >
            <Typography variant="h5" gutterBottom sx={{ fontWeight: 600 }}>
              Your Trains
            </Typography>
            {trains.length === 0 ? (
              <Box textAlign="center" py={4}>
                <TrainIcon sx={{ fontSize: 64, color: 'text.secondary', mb: 2 }} />
                <Typography variant="h6" color="text.secondary" gutterBottom>
                  No trains found
                </Typography>
                <Typography variant="body2" color="text.secondary" mb={3}>
                  Get started by adding your first train
                </Typography>
                <Button 
                  variant="contained" 
                  startIcon={<Add />}
                  onClick={openTrainCreate}
                  sx={{
                    background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                  }}
                >
                  Add New Train
                </Button>
              </Box>
            ) : (
              <Grid container spacing={3}>
                {trains.map(train => (
                  <Grid item xs={12} md={6} lg={4} key={train._id}>
                    <TrainCard train={train} />
                  </Grid>
                ))}
              </Grid>
            )}
          </Paper>
        </Grid>

        {/* Schedule List if viewing schedules for a train */}
        {viewingSchedulesFor && (
          <Grid item xs={12}>
            <Paper sx={{ p: 3 }}>
              <Typography variant="h5" gutterBottom sx={{ fontWeight: 600 }}>
                Schedules for {viewingSchedulesFor.name}
              </Typography>
              {schedules.length === 0 ? (
                <Box textAlign="center" py={4}>
                  <ScheduleIcon sx={{ fontSize: 64, color: 'text.secondary', mb: 2 }} />
                  <Typography variant="h6" color="text.secondary" gutterBottom>
                    No schedules found
                  </Typography>
                  <Typography variant="body2" color="text.secondary" mb={3}>
                    Add a schedule for this train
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
                  {schedules.map(schedule => (
                    <ScheduleCard key={schedule._id} schedule={schedule} />
                  ))}
                </Box>
              )}
            </Paper>
          </Grid>
        )}
      </Grid>

      {/* Train Form Modal */}
      <Dialog 
        open={isTrainModalOpen} 
        onClose={() => setIsTrainModalOpen(false)}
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
          {editingTrain ? 'Edit Train' : 'Add New Train'}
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
            train={trainForScheduling}
            editingSchedule={editingSchedule}
            onSave={handleSaveSchedule}
            onClose={() => setIsScheduleModalOpen(false)}
          />
        </DialogContent>
      </Dialog>
      
      {/* Floating Action Button */}
      <Fab 
        color="primary" 
        sx={{ 
          position: 'fixed', 
          bottom: 16, 
          right: 16,
          background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
        }}
        onClick={openTrainCreate}
      >
        <Add />
      </Fab>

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
