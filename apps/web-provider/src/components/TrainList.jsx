// This component now correctly receives the 'onViewSchedules' prop
export const TrainList = ({ trains, onEdit, onDelete, onAddSchedule, onViewSchedules }) => {
  if (!trains || trains.length === 0) {
    return <p>No trains found. Click "Add New Train" to get started.</p>;
  }

  return (
    <ul className="trains-list">
      {trains.map(train => (
        <li key={train._id}>
          <div>
            <strong>{train.name}</strong> (#{train.number})
            <br />
            {/* Added a check to prevent errors if stops array is missing */}
            <small>{train.stops?.length || 0} stops: {train.startStationCode} → {train.endStationCode}</small>
          </div>
          <div className="train-actions">
            <button className="view-schedules-button" onClick={() => onViewSchedules(train)}>View Schedules</button>
            <button className="schedule-button" onClick={() => onAddSchedule(train)}>+ Add Schedule</button>
            <button className="edit-button" onClick={() => onEdit(train)}>Edit</button>
            <button className="delete-button" onClick={() => onDelete(train._id)}>Delete</button>
          </div>
        </li>
      ))}
    </ul>
  );
};