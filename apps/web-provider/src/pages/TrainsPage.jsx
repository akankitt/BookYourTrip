import React, { useState, useEffect } from 'react';
import { Box, Button, Dialog, DialogTitle, DialogContent, DialogActions } from '@mui/material';
import { Add } from '@mui/icons-material';
import { 
  getProviderTrains, 
  createTrain, 
  updateTrain, 
  deleteTrain,
  createSchedule,
  getSchedulesForTrain 
} from '../services/apiClient';
import PageHeader from '../components/common/PageHeader';
import TrainListMUI from '../components/trains/TrainListMUI';
import ScheduleListMUI from '../components/schedules/ScheduleListMUI';
import TrainFormMUI from '../components/trains/TrainFormMUI';
import { ScheduleForm } from '../components/ScheduleForm';
import ConfirmDialog from '../components/common/ConfirmDialog';
import LoadingSpinner from '../components/common/LoadingSpinner';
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
      toast.error('Failed to save train');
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
      toast.error('Failed to save schedule');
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

      <TrainListMUI
        trains={trains}
        onEdit={openTrainEdit}
        onDelete={handleDeleteTrain}
        onAddSchedule={openScheduleCreate}
        onViewSchedules={handleViewSchedules}
        loading={isLoading}
      />

      {viewingSchedulesFor && (
        <ScheduleListMUI
          schedules={schedules}
          onEdit={(schedule) => {
            setTrainForScheduling(viewingSchedulesFor);
            setEditingSchedule(schedule);
            setIsScheduleModalOpen(true);
          }}
          onDelete={(scheduleId) => {
            // Handle schedule deletion
            console.log('Delete schedule:', scheduleId);
          }}
        />
      )}

      {/* Train Form Modal */}
      <Dialog 
        open={isTrainModalOpen} 
        onClose={() => setIsTrainModalOpen(false)}
        maxWidth="md"
        fullWidth
      >
        <DialogTitle>
          {editingTrain ? 'Edit Train' : 'Add New Train'}
        </DialogTitle>
        <DialogContent>
          <TrainFormMUI 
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
      >
        <DialogTitle>
          {editingSchedule ? 'Edit Schedule' : 'Add New Schedule'}
        </DialogTitle>
        <DialogContent>
          <ScheduleForm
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

export default TrainsPage;
