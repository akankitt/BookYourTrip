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

export const socialButtonsStyles = {
  container: {
    direction: 'row',
    spacing: 2,
    justifyContent: 'center',
    mb: 4,
  },
  facebook: {
    color: '#3b5998',
    border: '1px solid #e0e0e0',
    '&:hover': { 
      transform: 'translateY(-2px)',
      backgroundColor: 'rgba(59, 89, 152, 0.1)',
    },
    transition: 'all 0.3s ease',
  },
  twitter: {
    color: '#1da1f2',
    border: '1px solid #e0e0e0',
    '&:hover': { 
      transform: 'translateY(-2px)',
      backgroundColor: 'rgba(29, 161, 242, 0.1)',
    },
    transition: 'all 0.3s ease',
  },
  google: {
    color: '#db4437',
    border: '1px solid #e0e0e0',
    '&:hover': { 
      transform: 'translateY(-2px)',
      backgroundColor: 'rgba(219, 68, 55, 0.1)',
    },
    transition: 'all 0.3s ease',
  },
  github: {
    color: '#333',
    border: '1px solid #e0e0e0',
    '&:hover': { 
      transform: 'translateY(-2px)',
      backgroundColor: 'rgba(51, 51, 51, 0.1)',
    },
    transition: 'all 0.3s ease',
  },
};

export const formUtilityStyles = {
  rememberMeContainer: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    mb: 3,
  },
  checkboxContainer: {
    display: 'flex',
    justifyContent: 'center',
    mb: 4,
  },
  divider: {
    mb: 4,
  },
  navigationLink: {
    color: 'primary.main',
    textDecoration: 'none',
    fontWeight: 600,
    '&:hover': { textDecoration: 'underline' },
  },
  forgotPasswordLink: {
    textDecoration: 'none',
  },
};
