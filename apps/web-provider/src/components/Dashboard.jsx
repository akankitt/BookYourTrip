import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { 
  getProviderTrains, createTrain, updateTrain, deleteTrain, 
  createSchedule, getSchedulesForTrain, updateSchedule, deleteSchedule 
} from '../services/apiClient';
import { TrainList } from './TrainList';
import { TrainForm } from './TrainForm';
import { ScheduleForm } from './ScheduleForm';
import { ScheduleList } from './ScheduleList';

export const Dashboard = () => {
  const { user, logout } = useAuth();
  const [trains, setTrains] = useState([]);
  const [schedules, setSchedules] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  
  const [isTrainModalOpen, setIsTrainModalOpen] = useState(false);
  const [isScheduleModalOpen, setIsScheduleModalOpen] = useState(false);
  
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
      } else {
        await createTrain(trainData);
      }
      setIsTrainModalOpen(false);
      fetchTrains();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to save train.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleDeleteTrain = async (trainId) => {
    if (window.confirm('Are you sure you want to delete this train? This will also delete all its schedules.')) {
        setIsLoading(true);
        setError(null);
        try {
            await deleteTrain(trainId);
            fetchTrains();
        } catch (err) {
            setError(err.response?.data?.error || 'Failed to delete train.');
        } finally {
            setIsLoading(false);
        }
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
    } finally {
        setIsLoading(false);
    }
  };
  
  const handleSaveSchedule = async (scheduleData) => {
    setIsLoading(true);
    setError(null);
    try {
        if (editingSchedule) {
            await updateSchedule(editingSchedule._id, scheduleData);
        } else {
            await createSchedule(scheduleData);
        }
        setIsScheduleModalOpen(false);
        if (viewingSchedulesFor) { // Refresh the list if it's open
            handleViewSchedules(viewingSchedulesFor);
        }
    } catch (err) {
        setError(err.response?.data?.error || 'Failed to save schedule.');
    } finally {
        setIsLoading(false);
    }
  };

  const handleDeleteSchedule = async (scheduleId) => {
      if (window.confirm('Are you sure you want to delete this schedule?')) {
          setIsLoading(true);
          setError(null);
          try {
              await deleteSchedule(scheduleId);
              if (viewingSchedulesFor) { // Refresh the list
                  handleViewSchedules(viewingSchedulesFor);
              }
          } catch (err) {
              setError(err.response?.data?.error || 'Failed to delete schedule.');
          } finally {
              setIsLoading(false);
          }
      }
  };

  const openTrainCreate = () => { setEditingTrain(null); setIsTrainModalOpen(true); };
  const openTrainEdit = (train) => { setEditingTrain(train); setIsTrainModalOpen(true); };
  const openScheduleCreate = (train) => { setTrainForScheduling(train); setEditingSchedule(null); setIsScheduleModalOpen(true); };
  const openScheduleEdit = (schedule) => { setTrainForScheduling(viewingSchedulesFor); setEditingSchedule(schedule); setIsScheduleModalOpen(true); };

  return (
    <div>
      <div className="dashboard-header">
        <h2>Provider Dashboard</h2>
        <div>
          <span>Welcome, <strong>{user.name}</strong></span>
          <button className="logout-button" onClick={logout}>Logout</button>
        </div>
      </div>
      <hr />
      <div className="dashboard-actions">
        <h3>Your Trains</h3>
        <button onClick={openTrainCreate}>+ Add New Train</button>
      </div>

      {isLoading && <p className="message loading">Loading...</p>}
      {error && <p className="message error">{error}</p>}
      
      {!isLoading && !error && (
        <div className="main-content">
          {/* --- THE FIX IS HERE --- */}
          {/* We are now correctly passing 'onViewSchedules' as a prop */}
          <TrainList 
            trains={trains} 
            onEdit={openTrainEdit} 
            onDelete={handleDeleteTrain}
            onAddSchedule={openScheduleCreate}
            onViewSchedules={handleViewSchedules}
          />
          {viewingSchedulesFor && (
            <ScheduleList 
                schedules={schedules}
                onEdit={openScheduleEdit}
                onDelete={handleDeleteSchedule}
            />
          )}
        </div>
      )}
      
      {isTrainModalOpen && (
        <TrainForm 
          editingTrain={editingTrain}
          onSave={handleSaveTrain}
          onClose={() => setIsTrainModalOpen(false)} 
        />
      )}
      
      {isScheduleModalOpen && (
        <ScheduleForm
          train={trainForScheduling}
          editingSchedule={editingSchedule}
          onSave={handleSaveSchedule}
          onClose={() => setIsScheduleModalOpen(false)}
        />
      )}
    </div>
  );
};