import { useState, useEffect } from 'react';

// This component now accepts an 'editingSchedule' prop.
// If 'editingSchedule' is provided, the form operates in "Edit" mode.
// Otherwise, it operates in "Create" mode using the 'train' prop.
export const ScheduleForm = ({ train, editingSchedule, onSave, onClose }) => {
  // --- STATE MANAGEMENT ---
  const [date, setDate] = useState('');
  const [status, setStatus] = useState('active');
  const [legs, setLegs] = useState([]);

  // --- LIFECYCLE HOOK ---
  // This powerful effect populates the form based on the mode (Create vs. Edit).
  useEffect(() => {
    if (editingSchedule) {
      // --- EDIT MODE ---
      // Populate form from the existing schedule's data.
      setDate(new Date(editingSchedule.date).toISOString().split('T')[0]); // Format YYYY-MM-DD for the date input
      setStatus(editingSchedule.status);

      // Re-create the legs with the _display property for the UI, using the train context.
      const displayLegs = editingSchedule.legs.map((leg) => ({
          ...leg,
          _display: {
              startCode: train.stops.find(s => s.index === leg.startStationIndex)?.code || '?',
              endCode: train.stops.find(s => s.index === leg.endStationIndex)?.code || '?',
          }
      }));
      setLegs(displayLegs);

    } else if (train) {
      // --- CREATE MODE ---
      // Generate a blank form structure from the train's data.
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
          durationMinutes: '',
          detailsByCoach: initialDetailsByCoach,
          _display: { // Temporary data for UI display only
            startCode: startStop.code,
            endCode: endStop.code,
          }
        });
      }
      setLegs(initialLegs);
    }
  }, [train, editingSchedule]); // Re-run this effect if the props change

  // --- EVENT HANDLERS ---
  const handleDetailChange = (legIndex, coachIndex, event) => {
    const { name, value } = event.target;
    const newLegs = [...legs];
    newLegs[legIndex].detailsByCoach[coachIndex] = { ...newLegs[legIndex].detailsByCoach[coachIndex], [name]: value };
    setLegs(newLegs);
  };
  
  const handleLegChange = (legIndex, event) => {
      const { name, value } = event.target;
      const newLegs = [...legs];
      newLegs[legIndex] = { ...newLegs[legIndex], [name]: value };
      setLegs(newLegs);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    // Prepare the final data object in the format the backend expects.
    const scheduleData = {
      trainId: train._id,
      date: new Date(date).toISOString(),
      status: status,
      legs: legs.map(leg => ({ // Clean the data for submission
          startStationIndex: leg.startStationIndex,
          endStationIndex: leg.endStationIndex,
          durationMinutes: parseInt(leg.durationMinutes, 10),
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
          <div className="form-group-row">
            <div className="form-group">
              <label htmlFor="schedule-date">Schedule Date</label>
              <input id="schedule-date" type="date" value={date} onChange={(e) => setDate(e.target.value)} required />
            </div>
            {editingSchedule && ( // Only show status dropdown in edit mode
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
          <h3>Journey Legs</h3>
          {legs.map((leg, legIndex) => (
            <div key={legIndex} className="leg-section">
              <h4>Leg {legIndex + 1}: {leg._display.startCode} → {leg._display.endCode}</h4>
              <div className="form-group">
                <label>Duration (in minutes)</label>
                <input type="number" name="durationMinutes" value={leg.durationMinutes} onChange={(e) => handleLegChange(legIndex, e)} required />
              </div>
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