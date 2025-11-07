// Form styles for auth pages
export const formFieldStyles = {
  textField: {
    mb: { xs: 2.5, md: 3 },
    '& .MuiOutlinedInput-root': {
      borderRadius: 2,
      backgroundColor: '#fff',
      fontSize: { xs: '1rem', md: '1rem' },
      '&:hover .MuiOutlinedInput-notchedOutline': {
        borderColor: '#1976d2',
      },
      '&.Mui-focused .MuiOutlinedInput-notchedOutline': {
        borderColor: '#1976d2',
        borderWidth: 2,
      },
    },
    '& .MuiInputLabel-root': {
      color: '#666',
      fontSize: { xs: '1rem', md: '1rem' },
      '&.Mui-focused': {
        color: '#1976d2',
      },
    },
    '& .MuiOutlinedInput-input': {
      padding: { xs: '16px 14px', md: '18px 14px' },
    },
  },
  nameFields: {
    container: {
      spacing: 2,
      mb: { xs: 2.5, md: 3 },
    },
  },
};

export const formButtonStyles = {
  primary: {
    mb: { xs: 3, md: 4 },
    py: { xs: 1.5, md: 1.8 },
    background: 'linear-gradient(45deg, #667eea 30%, #764ba2 90%)',
    fontWeight: 600,
    fontSize: { xs: '1rem', md: '1.1rem' },
    textTransform: 'none',
    borderRadius: 2,
    '&:hover': {
      background: 'linear-gradient(45deg, #5a6fd8 30%, #6a4190 90%)',
      transform: 'translateY(-2px)',
      boxShadow: '0 8px 25px rgba(102, 126, 234, 0.4)',
    },
    '&:disabled': {
      background: '#ccc',
      transform: 'none',
    },
    transition: 'all 0.3s ease',
  },
};

export const formUtilityStyles = {
  navigationLink: {
    color: '#1976d2',
    textDecoration: 'none',
    fontWeight: 600,
    '&:hover': {
      color: '#1565c0',
      textDecoration: 'underline',
    },
    transition: 'color 0.3s ease',
  },
  forgotPassword: {
    color: '#666',
    textDecoration: 'none',
    fontSize: '0.9rem',
    '&:hover': {
      color: '#1976d2',
      textDecoration: 'underline',
    },
    transition: 'color 0.3s ease',
  },
};

// Legacy support for existing components
export const formStyles = {
  container: {
    display: 'flex',
    flexDirection: 'column',
    gap: { xs: 2.5, md: 3 },
    width: '100%',
  },
  textField: formFieldStyles.textField,
  submitButton: formButtonStyles.primary,
  toggleButton: formUtilityStyles.navigationLink,
};

export const messageStyles = {
  container: {
    py: 1.5,
    px: 2,
    borderRadius: 1.5,
    my: 1,
    fontSize: '0.9rem',
  },
  error: {
    backgroundColor: '#ffebee',
    color: '#c62828',
    border: '1px solid #ffcdd2',
  },
  success: {
    backgroundColor: '#e8f5e8',
    color: '#2e7d32',
    border: '1px solid #c8e6c9',
  },
  warning: {
    backgroundColor: '#fff3e0',
    color: '#ef6c00',
    border: '1px solid #ffcc02',
  },
};
