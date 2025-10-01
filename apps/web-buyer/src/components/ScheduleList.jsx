import styles from './ScheduleList.module.css';

const ScheduleList = ({ schedules, onBook }) => {
  return (
    <div className={styles.list}>
      <h2>Available Trains</h2>
      {schedules.map(schedule => (
        <div key={schedule._id} className={styles.card}>
          <div className={styles.trainInfo}>
            <h3>{schedule.trainId.name} ({schedule.trainId.number})</h3>
            <p>Date: {new Date(schedule.date).toLocaleDateString()}</p>
          </div>
          <div className={styles.bookingAction}>
            {/* Find the lowest price to display */}
            <p className={styles.price}>
              Starts from ₹{Math.min(...schedule.basePrices.map(p => p.price))}
            </p>
            <button onClick={() => onBook(schedule)}>Book Now</button>
          </div>
        </div>
      ))}
    </div>
  );
};

export default ScheduleList;