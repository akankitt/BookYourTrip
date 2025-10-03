import React, { useEffect } from 'react';
import './SuccessToast.css';

export const Toast = ({ message, type, onClose }) => {
  useEffect(() => {
    // Automatically close the toast after 4 seconds
    const timer = setTimeout(() => {
      onClose();
    }, 4000);

    // Cleanup the timer if the component is unmounted
    return () => clearTimeout(timer);
  }, [onClose]);

  return (
    <div className={`toast-notification ${type}`}>
      <p>{message}</p>
      <button className="toast-close-btn" onClick={onClose}>&times;</button>
    </div>
  );
};