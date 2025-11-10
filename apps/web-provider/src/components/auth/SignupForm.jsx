import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Container,
  Box,
  TextField,
  Button,
  Typography,
  Alert,
  Link,
  InputAdornment,
  IconButton,
  Grid,
  Card,
  CardContent,
  Stack,
} from '@mui/material';
import { 
  Visibility, 
  VisibilityOff, 
  Email, 
  Lock, 
  Person,
  CheckCircleOutline,
  SecurityOutlined,
  Speed,
  Support
} from '@mui/icons-material';
import { useAuth } from '../../context/AuthContext';
import LoadingSpinner from '../common/LoadingSpinner';
import {
  authContainerStyles,
  decorativeShapeStyles,
  authGridStyles,
  authCardStyles,
  authCardContentStyles,
  marketingTypographyStyles,
  featureListStyles,
  formFieldStyles,
  formButtonStyles,
  formUtilityStyles,
  authTypographyStyles,
} from '../../styles/auth';

const SignupForm = () => {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
  });
  const [errors, setErrors] = useState({});
  const [generalError, setGeneralError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');
  const [passwordValidation, setPasswordValidation] = useState({
    hasMinLength: false,
    hasUpperCase: false,
    hasLowerCase: false,
    hasNumber: false,
    hasSpecialChar: false,
  });
  
  const { signup } = useAuth();
  const navigate = useNavigate();

  // Password validation function
  const validatePassword = (password) => {
    const validation = {
      hasMinLength: password.length >= 8,
      hasUpperCase: /[A-Z]/.test(password),
      hasLowerCase: /[a-z]/.test(password),
      hasNumber: /\d/.test(password),
      hasSpecialChar: /[!@#$%^&*(),.?":{}|<>]/.test(password),
    };
    
    setPasswordValidation(validation);
    
    const isValid = Object.values(validation).every(Boolean);
    return isValid;
  };

  // Get password requirements text
  const getPasswordRequirementsText = () => {
    if (!formData.password) return 'Password requirements:';
    
    const requirements = [
      { key: 'hasMinLength', text: 'At least 8 characters', valid: passwordValidation.hasMinLength },
      { key: 'hasUpperCase', text: 'One uppercase letter (A-Z)', valid: passwordValidation.hasUpperCase },
      { key: 'hasLowerCase', text: 'One lowercase letter (a-z)', valid: passwordValidation.hasLowerCase },
      { key: 'hasNumber', text: 'One number (0-9)', valid: passwordValidation.hasNumber },
      { key: 'hasSpecialChar', text: 'One special character (!@#$%^&*)', valid: passwordValidation.hasSpecialChar },
    ];
    
    const failedRequirements = requirements.filter(req => !req.valid);
    
    if (failedRequirements.length === 0) {
      return 'Password meets all requirements ✓';
    }
    
    return `Missing: ${failedRequirements.map(req => req.text).join(', ')}`;
  };

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
    
    // Validate password in real-time
    if (name === 'password') {
      validatePassword(value);
    }
    
    if (errors[name]) {
      setErrors(prev => ({ ...prev, [name]: '' }));
    }
    setGeneralError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    setErrors({});
    setGeneralError('');

    // Client-side validation
    const validationErrors = {};
    
    // Name validation
    if (!formData.name.trim()) {
      validationErrors.name = 'Name is required';
    } else if (formData.name.trim().length < 2) {
      validationErrors.name = 'Name must be at least 2 characters';
    }
    
    // Email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!formData.email.trim()) {
      validationErrors.email = 'Email is required';
    } else if (!emailRegex.test(formData.email)) {
      validationErrors.email = 'Please enter a valid email address';
    }
    
    // Password validation
    if (!formData.password) {
      validationErrors.password = 'Password is required';
    } else if (!validatePassword(formData.password)) {
      validationErrors.password = 'Password does not meet the required format';
    }
    
    // If there are validation errors, display them and stop
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      setIsLoading(false);
      return;
    }

    try {
      await signup(formData.name, formData.email, formData.password, 'provider');
      setSuccessMessage('Account created successfully! Please sign in.');
      setTimeout(() => {
        navigate('/login');
      }, 2000);
    } catch (err) {
      if (err.isValidationError) {
        setErrors(err.errors);
      } else {
        setGeneralError(err.response?.data?.error || 'Failed to create account');
      }
    } finally {
      setIsLoading(false);
    }
  };

  if (isLoading) {
    return <LoadingSpinner message="Creating your account..." />;
  }

  return (
    <Box sx={authContainerStyles}>
      {/* Decorative shapes */}
      <Box sx={decorativeShapeStyles.circle} />
      <Box sx={decorativeShapeStyles.square} />

      <Container maxWidth="xl" sx={{ width: '100%', height: '100vh', px: { xs: 2, sm: 3 } }}>
        <Grid container sx={{ minHeight: '100vh', alignItems: 'center' }}>
          {/* Left Side - Marketing Content */}
          <Grid 
            item 
            xs={12} 
            md={6} 
            sx={{ 
              ...authGridStyles.leftColumn, 
              order: { xs: 2, md: 1 },
              minHeight: { xs: 'auto', md: '100vh' },
            }}
          >
            <Typography variant="h2" sx={marketingTypographyStyles.mainHeading}>
              The best platform{' '}
              <Box component="span" sx={marketingTypographyStyles.brandText}>
                for your railway business
              </Box>
            </Typography>
            
            <Typography variant="h6" sx={marketingTypographyStyles.subtitle}>
              Join thousands of railway providers who trust RailConnect to manage 
              their operations efficiently. Start your journey with our comprehensive 
              platform designed specifically for train service providers.
            </Typography>

            <Stack {...featureListStyles.container}>
              <Box sx={featureListStyles.item}>
                <CheckCircleOutline sx={featureListStyles.icon} />
                <Typography variant="body1" sx={marketingTypographyStyles.featureText}>
                  Complete train fleet management
                </Typography>
              </Box>
              
              <Box sx={featureListStyles.item}>
                <SecurityOutlined sx={featureListStyles.icon} />
                <Typography variant="body1" sx={marketingTypographyStyles.featureText}>
                  Industry-standard security measures
                </Typography>
              </Box>
              
              <Box sx={featureListStyles.item}>
                <Speed sx={featureListStyles.icon} />
                <Typography variant="body1" sx={marketingTypographyStyles.featureText}>
                  Real-time analytics and reporting
                </Typography>
              </Box>
              
              <Box sx={featureListStyles.item}>
                <Support sx={featureListStyles.icon} />
                <Typography variant="body1" sx={marketingTypographyStyles.featureText}>
                  Dedicated customer success team
                </Typography>
              </Box>
            </Stack>
          </Grid>

          {/* Right Side - Signup Form */}
          <Grid 
            item 
            xs={12} 
            md={6} 
            sx={{ 
              ...authGridStyles.rightColumn, 
              order: { xs: 1, md: 2 },
              minHeight: { xs: 'auto', md: '100vh' },
            }}
          >
            <Card sx={authCardStyles}>
              <CardContent sx={authCardContentStyles}>
                <Typography {...authTypographyStyles.pageTitle}>
                  Create Account
                </Typography>
                <Typography {...authTypographyStyles.pageSubtitle}>
                  Join as a Train Provider
                </Typography>

                {successMessage && (
                  <Alert severity="success" sx={{ mb: 3, borderRadius: 2 }}>
                    {successMessage}
                  </Alert>
                )}

                {generalError && (
                  <Alert severity="error" sx={{ mb: 3, borderRadius: 2 }}>
                    {generalError}
                  </Alert>
                )}

                <Box component="form" onSubmit={handleSubmit}>
                  <TextField
                    fullWidth
                    label="Full Name"
                    name="name"
                    type="text"
                    value={formData.name}
                    onChange={handleChange}
                    error={!!errors.name}
                    helperText={errors.name || 'Enter your full name (minimum 2 characters)'}
                    sx={formFieldStyles.textField}
                    InputProps={{
                      startAdornment: (
                        <InputAdornment position="start">
                          <Person color="action" />
                        </InputAdornment>
                      ),
                    }}
                  />

                  <TextField
                    fullWidth
                    label="Email"
                    name="email"
                    type="email"
                    value={formData.email}
                    onChange={handleChange}
                    error={!!errors.email}
                    helperText={errors.email || 'Enter a valid email address'}
                    sx={formFieldStyles.textField}
                    InputProps={{
                      startAdornment: (
                        <InputAdornment position="start">
                          <Email color="action" />
                        </InputAdornment>
                      ),
                    }}
                  />

                  <TextField
                    fullWidth
                    label="Password"
                    name="password"
                    type={showPassword ? 'text' : 'password'}
                    value={formData.password}
                    onChange={handleChange}
                    error={!!errors.password || (formData.password && !Object.values(passwordValidation).every(Boolean))}
                    helperText={errors.password || getPasswordRequirementsText()}
                    sx={formFieldStyles.textField}
                    InputProps={{
                      startAdornment: (
                        <InputAdornment position="start">
                          <Lock color="action" />
                        </InputAdornment>
                      ),
                      endAdornment: (
                        <InputAdornment position="end">
                          <IconButton
                            onClick={() => setShowPassword(!showPassword)}
                            edge="end"
                          >
                            {showPassword ? <VisibilityOff /> : <Visibility />}
                          </IconButton>
                        </InputAdornment>
                      ),
                    }}
                  />

                  <Button
                    type="submit"
                    fullWidth
                    variant="contained"
                    size="large"
                    disabled={
                      isLoading || 
                      !formData.name.trim() || 
                      !formData.email.trim() || 
                      !formData.password || 
                      !Object.values(passwordValidation).every(Boolean)
                    }
                    sx={formButtonStyles.primary}
                  >
                    {isLoading ? 'Creating Account...' : 'Sign Up'}
                  </Button>

                  <Typography {...authTypographyStyles.navigationText}>
                    Already have an account?{' '}
                    <Link
                      component="button"
                      variant="body2"
                      onClick={() => navigate('/login')}
                      sx={formUtilityStyles.navigationLink}
                    >
                      Sign in here
                    </Link>
                  </Typography>
                </Box>
              </CardContent>
            </Card>
          </Grid>
        </Grid>
      </Container>
    </Box>
  );
};

export default SignupForm;