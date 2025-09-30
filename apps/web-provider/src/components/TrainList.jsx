export const TrainList = ({ trains, onEdit, onDelete }) => {
  if (trains.length === 0) {
    return <p>No trains found. Click "Add New Train" to get started.</p>;
  }

  return (
    <ul className="trains-list">
      {trains.map(train => (
        <li key={train._id}>
          <div>
            <strong>{train.name}</strong> (#{train.number})
            <br />
            <small>{train.startStationCode} → {train.endStationCode}</small>
          </div>
          <div className="train-actions">
            <button className="edit-button" onClick={() => onEdit(train)}>Edit</button>
            <button className="delete-button" onClick={() => onDelete(train._id)}>Delete</button>
          </div>
        </li>
      ))}
    </ul>
  );
};