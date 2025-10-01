import { useState } from 'react';
import { reserveTickets, confirmBooking } from '../services/apiClient';
import styles from './BookingModal.module.css';

const BookingModal = ({ schedule, searchCriteria, user, onClose }) => {
  // --- STATE WITHIN THE MODAL ---
  const [step, setStep] = useState('selection'); // 'selection', 'confirmation', 'success'
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  // User Selections
  const [selectedCoachId, setSelectedCoachId] = useState('');
  const [numSeats, setNumSeats] = useState(1);

  // Reservation details from backend
  const [reservation, setReservation] = useState(null);

  // Find the relevant travel segment from the schedule
  // NOTE: This assumes `searchCriteria.from` and `.to` are station names/codes
  // that need to be mapped to indices. This logic might need adjustment.
  const fromStop = schedule.trainId.stops.find(s => s.name === searchCriteria.from);
  const toStop = schedule.trainId.stops.find(s => s.name === searchCriteria.to);
  const relevantSegment = fromStop && toStop ? schedule.segments.find(
    (seg) => seg.fromIndex === fromStop.index && seg.toIndex === toStop.index
  ) : null;

  const handleReserve = async (e) => {
    e.preventDefault();
    if (!selectedCoachId) {
      setError('Please select a coach.');
      return;
    }
    setIsLoading(true);
    setError('');
    try {
      const reservationData = {
        scheduleId: schedule._id,
        userId: user._id,
        fromIndex: fromStop.index,
        toIndex: toStop.index,
        coachId: selectedCoachId,
        seatsBooked: numSeats,
      };
      const response = await reserveTickets(reservationData);
      setReservation(response);
      setStep('confirmation');
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to reserve seats.');
    } finally {
      setIsLoading(false);
    }
  };
  
  const handleConfirm = async () => {
    setIsLoading(true);
    setError('');
    try {
        await confirmBooking(reservation.reservationId);
        setStep('success');
    } catch (err) {
        setError(err.response?.data?.error || 'Failed to confirm booking.');
        // Go back to selection if confirmation fails (e.g., expired)
        setStep('selection');
        setReservation(null);
    } finally {
        setIsLoading(false);
    }
  };

  const renderContent = () => {
    if (step === 'success') {
      return (
        <div>
          <h2>Booking Confirmed!</h2>
          <p>Your tickets have been booked. Check "My Bookings" for details.</p>
          <button onClick={onClose}>Close</button>
        </div>
      );
    }

    if (step === 'confirmation') {
      return (
        <div>
          <h2>Confirm Your Booking</h2>
          <p><strong>Train:</strong> {schedule.trainId.name}</p>
          <p><strong>From:</strong> {fromStop.name} | <strong>To:</strong> {toStop.name}</p>
          <p><strong>Seats:</strong> {numSeats} in Coach {selectedCoachId}</p>
          <hr />
          <h3>Total: ₹{reservation.totalAmount.toFixed(2)}</h3>
          <p className={styles.expiry}>Expires: {new Date(reservation.expiresAt).toLocaleTimeString()}</p>
          {error && <p className={styles.errorText}>{error}</p>}
          <div className={styles.buttonGroup}>
              <button onClick={() => setStep('selection')} className={styles.backButton}>Back</button>
              <button onClick={handleConfirm} disabled={isLoading}>{isLoading ? 'Confirming...' : 'Confirm & Pay'}</button>
          </div>
        </div>
      );
    }

    // Default step: 'selection'
    return (
        <form onSubmit={handleReserve}>
            <h2>Book Tickets for {schedule.trainId.name}</h2>
            <div className={styles.formGroup}>
                <label>Coach</label>
                <select value={selectedCoachId} onChange={(e) => setSelectedCoachId(e.target.value)} required>
                    <option value="" disabled>-- Select --</option>
                    {relevantSegment?.seatsByCoach.map(coach => {
                        const coachInfo = schedule.trainId.coaches.find(c => c.coachId === coach.coachId);
                        return (
                            <option key={coach.coachId} value={coach.coachId} disabled={coach.seatsLeft < numSeats}>
                                {coachInfo.type} ({coach.seatsLeft} available)
                            </option>
                        );
                    })}
                </select>
            </div>
            <div className={styles.formGroup}>
                <label>Seats</label>
                <input type="number" min="1" max="6" value={numSeats} onChange={(e) => setNumSeats(parseInt(e.target.value))} />
            </div>
            {error && <p className={styles.errorText}>{error}</p>}
            <button type="submit" disabled={isLoading}>{isLoading ? 'Reserving...' : 'Reserve Seats'}</button>
        </form>
    );
  };

  return (
    <div className={styles.modalOverlay} onClick={onClose}>
      <div className={styles.modalContent} onClick={(e) => e.stopPropagation()}>
        <button className={styles.closeButton} onClick={onClose}>&times;</button>
        {!relevantSegment ? <p className={styles.errorText}>Could not determine the travel route.</p> : renderContent()}
      </div>
    </div>
  );
};

export default BookingModal;