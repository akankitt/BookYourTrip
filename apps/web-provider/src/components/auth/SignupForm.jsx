import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Container,
  Paper,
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
  Divider,
  Stack,
  Checkbox,
  FormControlLabel,
} from '@mui/material';
import { 
  Visibility, 
  VisibilityOff, 
  Email, 
  Lock, 
  Person,
  Business,
  Google,
  Facebook,
  Twitter,
  GitHub,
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
  testimonialStyles,
  formFieldStyles,
  formButtonStyles,
  socialButtonsStyles,
  formUtilityStyles,
  authTypographyStyles,
} from '../../styles/auth';

const SignupForm = () => {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    agreeToNewsletter: false,
  });
  const [errors, setErrors] = useState({});
  const [generalError, setGeneralError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');
  
  const { signup } = useAuth();
  const navigate = useNavigate();

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
    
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

      <Container maxWidth="xl">
        <Grid container {...authGridStyles.container}>
          {/* Left Side - Marketing Content */}
          <Grid item xs={12} md={6} sx={authGridStyles.leftColumn}>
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

            <Box sx={testimonialStyles.container}>
              <Typography variant="body2" sx={testimonialStyles.quote}>
                "RailConnect transformed our operations completely. We went from manual 
                scheduling to a fully automated system in just one week!"
              </Typography>
              <Typography variant="body2" sx={testimonialStyles.author}>
                - Sarah Johnson, Metro Rail Services
              </Typography>
            </Box>
          </Grid>

          {/* Right Side - Signup Form */}
          <Grid item xs={12} md={6} sx={authGridStyles.rightColumn}>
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
                    helperText={errors.name}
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
                    helperText={errors.email}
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
                    error={!!errors.password}
                    helperText={errors.password || 'Password must be at least 6 characters'}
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

                  <Box sx={formUtilityStyles.checkboxContainer}>
                    <FormControlLabel
                      control={
                        <Checkbox
                          name="agreeToNewsletter"
                          checked={formData.agreeToNewsletter}
                          onChange={handleChange}
                        />
                      }
                      label={<Typography {...authTypographyStyles.checkboxLabel}>Subscribe to our newsletter</Typography>}
                    />
                  </Box>

                  <Button
                    type="submit"
                    fullWidth
                    variant="contained"
                    size="large"
                    disabled={isLoading}
                    sx={formButtonStyles.primary}
                  >
                    {isLoading ? 'Creating Account...' : 'Sign Up'}
                  </Button>

                  <Divider sx={formUtilityStyles.divider}>
                    <Typography {...authTypographyStyles.dividerText}>
                      or sign up with
                    </Typography>
                  </Divider>

                  <Stack {...socialButtonsStyles.container}>
                    <IconButton sx={socialButtonsStyles.facebook}>
                      <Facebook />
                    </IconButton>
                    <IconButton sx={socialButtonsStyles.twitter}>
                      <Twitter />
                    </IconButton>
                    <IconButton sx={socialButtonsStyles.google}>
                      <Google />
                    </IconButton>
                    <IconButton sx={socialButtonsStyles.github}>
                      <GitHub />
                    </IconButton>
                  </Stack>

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