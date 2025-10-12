import { useState, useEffect } from 'react';

export const TrainForm = ({ editingTrain, onSave, onClose }) => {
  // This component manages its own complex form state
  const [formData, setFormData] = useState({
    name: '',
    number: '',
    startStationCode: '',
    endStationCode: '',
    stops: [
      { index: 0, code: '', departureTime: '', arrivalTime: '', dayOffset: 0 }, 
      { index: 1, code: '', arrivalTime: '', departureTime: '', dayOffset: 0 }
    ],
    coaches: [{ coachId: '', type: '', totalSeats: '' }]
  });

  useEffect(() => {
    if (editingTrain) {
      // If we are editing, pre-fill the form with the train's data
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
      stops: [...prev.stops, { index: prev.stops.length, code: '', arrivalTime: '', departureTime: '', dayOffset: 0 }]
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
    <div className="modal-backdrop">
      <div className="modal-content">
        <h2>{editingTrain ? 'Edit Train' : 'Create New Train'}</h2>
        <form onSubmit={handleSubmit} className="train-form">
          {/* Basic Info */}
          <input name="name" value={formData.name} onChange={handleChange} placeholder="Train Name (e.g., Rajdhani Express)" required />
          <input name="number" value={formData.number} onChange={handleChange} placeholder="Train Number (e.g., 12301)" required />
          <input name="startStationCode" value={formData.startStationCode} onChange={handleChange} placeholder="Start Station Code (e.g., NDLS)" required />
          <input name="endStationCode" value={formData.endStationCode} onChange={handleChange} placeholder="End Station Code (e.g., HWH)" required />

          {/* Stops */}
          <div className="dynamic-section">
            <h3>Stops</h3>
            {formData.stops.map((stop, index) => (
              <div key={index} className="dynamic-item">
                <input name="code" value={stop.code} onChange={(e) => handleStopChange(index, e)} placeholder="Station Code" />
                <input name="arrivalTime" value={stop.arrivalTime} onChange={(e) => handleStopChange(index, e)} placeholder="Arrival Time (HH:MM)" />
                <input name="departureTime" value={stop.departureTime} onChange={(e) => handleStopChange(index, e)} placeholder="Departure Time (HH:MM)" />
                <input name="dayOffset" value={stop.dayOffset} type="number" onChange={(e) => handleStopChange(index, e)} placeholder="Day Offset" />
              </div>
            ))}
            <button type="button" onClick={addStop}>+ Add Stop</button>
          </div>

          {/* Coaches */}
          <div className="dynamic-section">
            <h3>Coaches</h3>
            {formData.coaches.map((coach, index) => (
              <div key={index} className="dynamic-item">
                <input name="coachId" value={coach.coachId} onChange={(e) => handleCoachChange(index, e)} placeholder="Coach ID (e.g., S1)" />
                <input name="type" value={coach.type} onChange={(e) => handleCoachChange(index, e)} placeholder="Type (e.g., Sleeper)" />
                <input name="totalSeats" value={coach.totalSeats} type="number" onChange={(e) => handleCoachChange(index, e)} placeholder="Total Seats" />
              </div>
            ))}
            <button type="button" onClick={addCoach}>+ Add Coach</button>
          </div>

          <div className="form-actions">
            <button type="submit">Save Train</button>
            <button type="button" className="cancel-button" onClick={onClose}>Cancel</button>
          </div>
        </form>
      </div>
    </div>
  );
};