import React, { useState, useEffect } from 'react';
import { TextField, InputAdornment, IconButton, Box, Tooltip } from '@mui/material';
import { AccessTime } from '@mui/icons-material';

const Time24HourInput = ({ 
  label, 
  value, 
  onChange, 
  name, 
  size = 'small', 
  required = false, 
  helperText = "Use 24-hour format (e.g., 14:30)",
  ...props 
}) => {
  const [displayValue, setDisplayValue] = useState('');
  const [error, setError] = useState('');
  const [focused, setFocused] = useState(false);

  useEffect(() => {
    setDisplayValue(value || '');
  }, [value]);

  const validateTime = (timeString) => {
    if (!timeString) return true;
    
    const timeRegex = /^([01]?[0-9]|2[0-3]):[0-5][0-9]$/;
    return timeRegex.test(timeString);
  };

  const formatTime = (input) => {
    // Remove any non-digit characters except colon
    let cleaned = input.replace(/[^\d:]/g, '');
    
    // Handle different input patterns
    if (cleaned.length <= 2) {
      // Just hours entered - validate range
      if (cleaned.length === 2 && parseInt(cleaned) > 23) {
        return '23';
      }
      return cleaned;
    } else if (cleaned.length === 3) {
      // Hours and first digit of minutes
      if (cleaned.includes(':')) {
        return cleaned;
      } else {
        let hours = cleaned.slice(0, 2);
        let minutes = cleaned.slice(2);
        if (parseInt(hours) > 23) hours = '23';
        return hours + ':' + minutes;
      }
    } else if (cleaned.length === 4) {
      // HHMM format
      if (cleaned.includes(':')) {
        return cleaned;
      } else {
        let hours = cleaned.slice(0, 2);
        let minutes = cleaned.slice(2);
        if (parseInt(hours) > 23) hours = '23';
        if (parseInt(minutes) > 59) minutes = '59';
        return hours + ':' + minutes;
      }
    } else if (cleaned.length > 4) {
      // Trim to HHMM
      const parts = cleaned.split(':');
      if (parts.length > 1) {
        let hours = parts[0].slice(0, 2);
        let minutes = parts[1].slice(0, 2);
        if (parseInt(hours) > 23) hours = '23';
        if (parseInt(minutes) > 59) minutes = '59';
        return hours + ':' + minutes;
      } else {
        let hours = cleaned.slice(0, 2);
        let minutes = cleaned.slice(2, 4);
        if (parseInt(hours) > 23) hours = '23';
        if (parseInt(minutes) > 59) minutes = '59';
        return hours + ':' + minutes;
      }
    }
    
    return cleaned;
  };

  const handleInputChange = (event) => {
    const input = event.target.value;
    const formatted = formatTime(input);
    
    setDisplayValue(formatted);
    
    // Validate the formatted time
    if (formatted && !validateTime(formatted)) {
      setError('Invalid time format. Use HH:MM (24-hour)');
    } else {
      setError('');
      // Only call onChange if the time is valid or empty
      if (onChange) {
        onChange({
          target: {
            name: name,
            value: formatted
          }
        });
      }
    }
  };

  const handleFocus = () => {
    setFocused(true);
  };

  const handleBlur = () => {
    setFocused(false);
    // Final validation and formatting on blur
    if (displayValue && !validateTime(displayValue)) {
      setError('Invalid time format. Use HH:MM (24-hour)');
    } else {
      setError('');
    }
  };

  const handleKeyDown = (event) => {
    // Allow backspace, delete, tab, escape, enter
    if ([8, 9, 27, 13, 46].includes(event.keyCode) ||
        // Allow Ctrl+A, Ctrl+C, Ctrl+V, Ctrl+X
        (event.keyCode === 65 && event.ctrlKey) ||
        (event.keyCode === 67 && event.ctrlKey) ||
        (event.keyCode === 86 && event.ctrlKey) ||
        (event.keyCode === 88 && event.ctrlKey) ||
        // Allow home, end, left, right
        (event.keyCode >= 35 && event.keyCode <= 39)) {
      return;
    }
    
    // Only allow numbers and colon
    if (!((event.keyCode >= 48 && event.keyCode <= 57) || // 0-9
          (event.keyCode >= 96 && event.keyCode <= 105) || // numpad 0-9
          event.keyCode === 186 || event.keyCode === 59)) { // colon
      event.preventDefault();
    }
  };

  const isValidCurrentTime = displayValue && validateTime(displayValue);

  return (
    <TextField
      {...props}
      fullWidth
      label={label}
      name={name}
      value={displayValue}
      onChange={handleInputChange}
      onFocus={handleFocus}
      onBlur={handleBlur}
      onKeyDown={handleKeyDown}
      size={size}
      required={required}
      error={!!error}
      helperText={error || helperText}
      placeholder="HH:MM"
      inputProps={{
        maxLength: 5,
        pattern: "[0-9]{2}:[0-9]{2}",
        'data-format': '24-hour',
        style: {
          fontFamily: 'monospace',
          fontSize: '14px',
          letterSpacing: '1px'
        }
      }}
      InputProps={{
        endAdornment: (
          <InputAdornment position="end">
            <Tooltip title="24-hour format (HH:MM)" arrow>
              <IconButton size="small" disabled>
                <AccessTime 
                  fontSize="small" 
                  sx={{ 
                    color: isValidCurrentTime ? 'success.main' : 
                           error ? 'error.main' : 
                           focused ? 'primary.main' : 'action.disabled'
                  }}
                />
              </IconButton>
            </Tooltip>
          </InputAdornment>
        ),
      }}
      sx={{
        '& .MuiOutlinedInput-root': {
          '&.Mui-focused': {
            '& .MuiOutlinedInput-notchedOutline': {
              borderColor: error ? 'error.main' : 'primary.main',
            },
          },
        },
      }}
    />
  );
};

export default Time24HourInput;
