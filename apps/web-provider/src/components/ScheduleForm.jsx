import { useState, useEffect } from 'react';

export const ScheduleForm = ({ train, editingSchedule, onSave, onClose }) => {
  const [date, setDate] = useState('');
  const [status, setStatus] = useState('active');
  const [legs, setLegs] = useState([]);

  useEffect(() => {
    if (editingSchedule) {
      // EDIT MODE: Populate form from existing schedule data
      setDate(new Date(editingSchedule.date).toISOString().split('T')[0]);
      setStatus(editingSchedule.status);
      const displayLegs = editingSchedule.legs.map((leg) => ({
          ...leg,
          _display: {
              startCode: train.stops.find(s => s.index === leg.startStationIndex)?.code || '?',
              endCode: train.stops.find(s => s.index === leg.endStationIndex)?.code || '?',
          }
      }));
      setLegs(displayLegs);
    } else if (train) {
      // CREATE MODE: Generate form structure from train data
      const initialLegs = [];
      for (let i = 0; i < train.stops.length - 1; i++) {
        const startStop = train.stops[i];
        const endStop = train.stops[i + 1];
        const initialDetailsByCoach = train.coaches.map(coach => ({
          coachId: coach.coachId,
          seatsLeft: coach.totalSeats,
          totalSeats: coach.totalSeats,
          price: ''
        }));
        initialLegs.push({
          startStationIndex: startStop.index,
          endStationIndex: endStop.index,
          detailsByCoach: initialDetailsByCoach,
          _display: { startCode: startStop.code, endCode: endStop.code }
        });
      }
      setLegs(initialLegs);
    }
  }, [train, editingSchedule]);

  const handleDetailChange = (legIndex, coachIndex, event) => {
    const { name, value } = event.target;
    const newLegs = [...legs];
    newLegs[legIndex].detailsByCoach[coachIndex] = { ...newLegs[legIndex].detailsByCoach[coachIndex], [name]: value };
    setLegs(newLegs);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const scheduleData = {
      trainId: train._id,
      date: new Date(date).toISOString(), // This line was causing the error
      status: status,
      legs: legs.map(leg => ({
          startStationIndex: leg.startStationIndex,
          endStationIndex: leg.endStationIndex,
          detailsByCoach: leg.detailsByCoach.map(detail => ({
              coachId: detail.coachId,
              price: parseFloat(detail.price),
              seatsLeft: parseInt(detail.seatsLeft, 10),
              totalSeats: parseInt(detail.totalSeats, 10)
          }))
      }))
    };
    onSave(scheduleData);
  };

  return (
    <div className="modal-backdrop">
      <div className="modal-content">
        <h2>{editingSchedule ? `Edit Schedule for ${train.name}` : `Create Schedule for ${train.name}`}</h2>
        <form onSubmit={handleSubmit} className="schedule-form">
          
          {/* --- THIS IS THE MISSING PART THAT HAS BEEN RESTORED --- */}
          <div className="form-group-row">
            <div className="form-group">
              <label htmlFor="schedule-date">Schedule Date</label>
              <input 
                id="schedule-date" 
                type="date" 
                value={date} 
                onChange={(e) => setDate(e.target.value)} 
                required 
              />
            </div>
            {editingSchedule && (
              <div className="form-group">
                <label htmlFor="schedule-status">Status</label>
                <select id="schedule-status" value={status} onChange={(e) => setStatus(e.target.value)}>
                  <option value="active">Active</option>
                  <option value="cancelled">Cancelled</option>
                </select>
              </div>
            )}
          </div>
          <hr />
          {/* --- END OF RESTORED PART --- */}

          <h3>Journey Legs - Base Pricing Setup</h3>
          <p style={{ marginBottom: '1rem', color: '#666', fontSize: '0.9rem' }}>
            Set your <strong>base prices</strong> for each route segment and coach type. 
            The system will automatically apply dynamic pricing (demand, urgency, day-of-week surcharges) on top of these base prices.
          </p>
          {legs.map((leg, legIndex) => (
            <div key={legIndex} className="leg-section">
              <h4>Leg {legIndex + 1}: {leg._display.startCode} → {leg._display.endCode}</h4>
              <h5>Coach Details</h5>
              {leg.detailsByCoach.map((coach, coachIndex) => (
                <div key={coachIndex} className="coach-detail-item">
                  <strong>{coach.coachId}</strong>
                  <input 
                    type="number" 
                    name="price" 
                    value={coach.price} 
                    onChange={(e) => handleDetailChange(legIndex, coachIndex, e)} 
                    placeholder="Base Price (₹)" 
                    required 
                    min="10"
                    step="10"
                  />
                  <input 
                    type="number" 
                    name="seatsLeft" 
                    value={coach.seatsLeft} 
                    onChange={(e) => handleDetailChange(legIndex, coachIndex, e)} 
                    placeholder="Seats Available" 
                    required 
                    min="0"
                    max={coach.totalSeats}
                  />
                </div>
              ))}
            </div>
          ))}
          <div className="form-actions">
            <button type="submit">Save Schedule</button>
            <button type="button" className="cancel-button" onClick={onClose}>Cancel</button>
          </div>
        </form>
      </div>
    </div>
  );
};