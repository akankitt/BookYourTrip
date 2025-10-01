import { useState, useEffect } from 'react';

export const ScheduleForm = ({ train, editingSchedule, onSave, onClose }) => {
  const [date, setDate] = useState('');
  const [status, setStatus] = useState('active');
  const [legs, setLegs] = useState([]);

  useEffect(() => {
    // This logic remains the same, but the objects we create are simpler.
    if (editingSchedule) {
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
          // --- CHANGE: durationMinutes is no longer initialized. ---
          detailsByCoach: initialDetailsByCoach,
          _display: { startCode: startStop.code, endCode: endStop.code }
        });
      }
      setLegs(initialLegs);
    }
  }, [train, editingSchedule]);

  // --- CHANGE: The handler for duration is removed. ---
  // const handleLegDurationChange = ... (This function is now deleted)
  
  const handleDetailChange = (legIndex, coachIndex, event) => {
    // This function is unchanged.
    const { name, value } = event.target;
    const newLegs = [...legs];
    newLegs[legIndex].detailsByCoach[coachIndex] = { ...newLegs[legIndex].detailsByCoach[coachIndex], [name]: value };
    setLegs(newLegs);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const scheduleData = {
      trainId: train._id,
      date: new Date(date).toISOString(),
      status: status,
      legs: legs.map(leg => ({ // Create the clean data object for submission
          startStationIndex: leg.startStationIndex,
          endStationIndex: leg.endStationIndex,
          // --- CHANGE: durationMinutes is no longer part of the payload. ---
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
        <h2>{editingSchedule ? 'Edit Schedule' : `Create Schedule for ${train.name}`}</h2>
        <form onSubmit={handleSubmit} className="schedule-form">
          {/* ... (date and status inputs are the same) ... */}
          <hr />
          <h3>Journey Legs</h3>
          {legs.map((leg, legIndex) => (
            <div key={legIndex} className="leg-section">
              <h4>Leg {legIndex + 1}: {leg._display.startCode} → {leg._display.endCode}</h4>
              
              {/* --- CHANGE: The duration input field is now removed. --- */}

              <h5>Coach Details</h5>
              {leg.detailsByCoach.map((coach, coachIndex) => (
                <div key={coachIndex} className="coach-detail-item">
                  <strong>{coach.coachId}</strong>
                  <input type="number" name="price" value={coach.price} onChange={(e) => handleDetailChange(legIndex, coachIndex, e)} placeholder="Base Price" required />
                  <input type="number" name="seatsLeft" value={coach.seatsLeft} onChange={(e) => handleDetailChange(legIndex, coachIndex, e)} placeholder="Seats Left" required />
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