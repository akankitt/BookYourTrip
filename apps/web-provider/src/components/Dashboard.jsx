import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { getProviderTrains, createTrain, updateTrain, deleteTrain } from '../services/apiClient';
import { TrainList } from './TrainList';
import { TrainForm } from './TrainForm';

export const Dashboard = () => {
  const { user, logout } = useAuth();
  const [trains, setTrains] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  
  // State for managing the create/edit modal
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingTrain, setEditingTrain] = useState(null);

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

  const handleOpenCreateModal = () => {
    setEditingTrain(null); // Ensure we're not editing
    setIsModalOpen(true);
  };
  
  const handleOpenEditModal = (train) => {
    setEditingTrain(train);
    setIsModalOpen(true);
  };

  const handleSaveTrain = async (trainData) => {
    setIsLoading(true);
    setError(null);
    try {
      if (editingTrain) {
        // Update existing train
        await updateTrain(editingTrain._id, trainData);
      } else {
        // Create new train
        await createTrain(trainData);
      }
      setIsModalOpen(false);
      fetchTrains(); // Refresh the list after saving
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to save train.');
    } finally {
      setIsLoading(false);
    }
  };
  
  const handleDeleteTrain = async (trainId) => {
    if (window.confirm('Are you sure you want to delete this train? This cannot be undone.')) {
        setIsLoading(true);
        setError(null);
        try {
            await deleteTrain(trainId);
            fetchTrains(); // Refresh the list
        } catch (err) {
            setError(err.response?.data?.error || 'Failed to delete train.');
        } finally {
            setIsLoading(false);
        }
    }
  };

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
        <button onClick={handleOpenCreateModal}>+ Add New Train</button>
      </div>

      {isLoading && <p className="message loading">Loading...</p>}
      {error && <p className="message error">{error}</p>}
      
      {!isLoading && !error && (
        <TrainList trains={trains} onEdit={handleOpenEditModal} onDelete={handleDeleteTrain} />
      )}
      
      {isModalOpen && (
        <TrainForm 
          editingTrain={editingTrain}
          onSave={handleSaveTrain}
          onClose={() => setIsModalOpen(false)} 
        />
      )}
    </div>
  );
};