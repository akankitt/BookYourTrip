import React, { useState, useEffect } from 'react';
import { 
  Box, 
  Button, 
  Dialog, 
  DialogTitle, 
  DialogContent,
  Grid,
  Card,
  CardContent,
  Typography,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
} from '@mui/material';
import { Add, Train as TrainIcon } from '@mui/icons-material';
import { 
  getProviderTrains, 
  getSchedulesForTrain,
  createSchedule,
  updateSchedule,
  deleteSchedule
} from '../services/apiClient';
import PageHeader from '../components/common/PageHeader';
import ScheduleListMUI from '../components/schedules/ScheduleListMUI';
import { ScheduleForm } from '../components/ScheduleForm';
import ConfirmDialog from '../components/common/ConfirmDialog';
import LoadingSpinner from '../components/common/LoadingSpinner';
import toast from 'react-hot-toast';

const SchedulesPage = () => {
  const [trains, setTrains] = useState([]);
  const [selectedTrain, setSelectedTrain] = useState(null);
  const [schedules, setSchedules] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isScheduleModalOpen, setIsScheduleModalOpen] = useState(false);
  const [editingSchedule, setEditingSchedule] = useState(null);
  const [deleteDialog, setDeleteDialog] = useState({ open: false, scheduleId: null });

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

  const handleDeleteSchedule = (scheduleId) => {
    setDeleteDialog({ open: true, scheduleId });
  };

  const confirmDeleteSchedule = async () => {
    const { scheduleId } = deleteDialog;
    setIsLoading(true);
    try {
      await deleteSchedule(scheduleId);
      toast.success('Schedule deleted successfully');
      if (selectedTrain) {
        await fetchSchedulesForTrain(selectedTrain._id);
      }
      setDeleteDialog({ open: false, scheduleId: null });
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

  if (isLoading && trains.length === 0) {
    return <LoadingSpinner message="Loading schedules..." />;
  }

  return (
    <Box>
      <PageHeader
        title="Schedule Management"
        subtitle="Manage your train schedules"
        actions={
          <Button 
            variant="contained" 
            startIcon={<Add />}
            onClick={openScheduleCreate}
            disabled={!selectedTrain}
          >
            Add New Schedule
          </Button>
        }
      />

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
            <ScheduleListMUI
              schedules={schedules}
              onEdit={openScheduleEdit}
              onDelete={handleDeleteSchedule}
              loading={isLoading}
            />
          ) : (
            <Card>
              <CardContent sx={{ textAlign: 'center', py: 4 }}>
                <TrainIcon sx={{ fontSize: 48, color: 'text.secondary', mb: 2 }} />
                <Typography variant="h6" color="text.secondary" gutterBottom>
                  Select a train to view schedules
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Choose a train from the dropdown to manage its schedules.
                </Typography>
              </CardContent>
            </Card>
          )}
        </Grid>
      </Grid>

      {/* Schedule Form Modal */}
      <Dialog 
        open={isScheduleModalOpen} 
        onClose={() => setIsScheduleModalOpen(false)}
        maxWidth="lg"
        fullWidth
      >
        <DialogTitle>
          {editingSchedule ? 'Edit Schedule' : 'Add New Schedule'}
        </DialogTitle>
        <DialogContent>
          <ScheduleForm
            train={selectedTrain}
            editingSchedule={editingSchedule}
            onSave={handleSaveSchedule}
            onClose={() => setIsScheduleModalOpen(false)}
          />
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <ConfirmDialog
        open={deleteDialog.open}
        onClose={() => setDeleteDialog({ open: false, scheduleId: null })}
        onConfirm={confirmDeleteSchedule}
        title="Delete Schedule"
        message="Are you sure you want to delete this schedule? This action cannot be undone."
        confirmText="Delete"
        confirmColor="error"
      />
    </Box>
  );
};

export default SchedulesPage;
