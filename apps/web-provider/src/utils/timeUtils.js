/**
 * Utility functions for time formatting and validation
 * 
 * This module provides functions to handle time formatting and validation
 * specifically for 24-hour format (HH:MM) to ensure compatibility with
 * the backend systems that expect time values in 24-hour format.
 */

/**
 * Formats a time string or Date object to 24-hour format (HH:MM)
 * @param {string|Date} time - Time to format
 * @returns {string} - Formatted time in HH:MM format
 */
export const formatTime24Hour = (time) => {
  if (!time) return '';
  
  let date;
  if (typeof time === 'string') {
    // If it's already in HH:MM format, return as is
    if (/^([01]?[0-9]|2[0-3]):[0-5][0-9]$/.test(time)) {
      return time;
    }
    date = new Date(time);
  } else {
    date = new Date(time);
  }
  
  if (isNaN(date.getTime())) {
    return '';
  }
  
  return date.toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false
  });
};

/**
 * Validates if a time string is in valid 24-hour format
 * @param {string} time - Time string to validate
 * @returns {boolean} - True if valid, false otherwise
 */
export const isValidTime24Hour = (time) => {
  if (!time) return false;
  const timeRegex = /^([01]?[0-9]|2[0-3]):[0-5][0-9]$/;
  return timeRegex.test(time);
};

/**
 * Converts 12-hour format time to 24-hour format
 * @param {string} time12h - Time in 12-hour format (e.g., "2:30 PM")
 * @returns {string} - Time in 24-hour format (e.g., "14:30")
 */
export const convert12to24Hour = (time12h) => {
  if (!time12h) return '';
  
  const [time, modifier] = time12h.split(' ');
  let [hours, minutes] = time.split(':');
  
  if (hours === '12') {
    hours = '00';
  }
  
  if (modifier === 'PM' || modifier === 'pm') {
    hours = parseInt(hours, 10) + 12;
  }
  
  return `${hours.toString().padStart(2, '0')}:${minutes}`;
};

/**
 * Converts 24-hour format time to 12-hour format
 * @param {string} time24h - Time in 24-hour format (e.g., "14:30")
 * @returns {string} - Time in 12-hour format (e.g., "2:30 PM")
 */
export const convert24to12Hour = (time24h) => {
  if (!time24h || !isValidTime24Hour(time24h)) return '';
  
  const [hours, minutes] = time24h.split(':');
  const hour = parseInt(hours, 10);
  
  if (hour === 0) {
    return `12:${minutes} AM`;
  } else if (hour < 12) {
    return `${hour}:${minutes} AM`;
  } else if (hour === 12) {
    return `12:${minutes} PM`;
  } else {
    return `${hour - 12}:${minutes} PM`;
  }
};

/**
 * Gets current time in 24-hour format
 * @returns {string} - Current time in HH:MM format
 */
export const getCurrentTime24Hour = () => {
  return new Date().toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false
  });
};
