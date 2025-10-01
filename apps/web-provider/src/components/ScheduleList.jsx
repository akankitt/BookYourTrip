export const ScheduleList = ({ schedules, onEdit, onDelete }) => {
  if (schedules.length === 0) {
    return <p className="message">No schedules found for this train.</p>;
  }

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC'
    });
  };

  return (
    <div className="schedule-list-container">
      <h4>Upcoming Schedules</h4>
      <ul className="schedule-list">
        {schedules.map(schedule => (
          <li key={schedule._id}>
            <span>
              <strong>Date:</strong> {formatDate(schedule.date)} | <strong>Status:</strong> <span className={`status-${schedule.status}`}>{schedule.status}</span>
            </span>
            <div className="schedule-actions">
              <button className="edit-button" onClick={() => onEdit(schedule)}>Edit</button>
              <button className="delete-button" onClick={() => onDelete(schedule._id)}>Delete</button>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
};