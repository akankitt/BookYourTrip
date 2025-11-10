import React, { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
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
  Train,
  CheckCircleOutline,
  SecurityOutlined,
  Speed,
  Support
} from '@mui/icons-material';
import { useAuth } from '../../context/AuthContext';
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

const LoginForm = () => {
  const [formData, setFormData] = useState({ email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [generalError, setGeneralError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const from = location.state?.from?.pathname || '/';

  const handleChange = (e) => {
    setFormData(prev => ({
      ...prev,
      [e.target.name]: e.target.value
    }));
    if (errors[e.target.name]) {
      setErrors(prev => ({ ...prev, [e.target.name]: '' }));
    }
    setGeneralError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    setErrors({});
    setGeneralError('');

    try {
      await login(formData.email, formData.password);
      navigate(from, { replace: true });
    } catch (err) {
      if (err.isValidationError) {
        setErrors(err.errors);
      } else {
        setGeneralError(err.response?.data?.error || 'Invalid email or password');
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Box sx={authContainerStyles}>
      {/* Decorative shapes */}
      <Box sx={decorativeShapeStyles.circle} />
      <Box sx={decorativeShapeStyles.square} />

      <Container maxWidth="xl" sx={{ width: '100%', minHeight: '100vh', px: { xs: 2, sm: 3 }, py: 4 }}>
        <Grid container sx={{ minHeight: 'auto', alignItems: 'flex-start' }}>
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
              Welcome Back to{' '}
              <Box component="span" sx={marketingTypographyStyles.brandText}>
                RailConnect
              </Box>
            </Typography>
            
            <Typography variant="h6" sx={marketingTypographyStyles.subtitle}>
              Access your account and continue your journey with us. Book trains, 
              manage bookings, and get AI-powered assistance.
            </Typography>

            <Stack {...featureListStyles.container}>
              <Box sx={featureListStyles.item}>
                <Train sx={featureListStyles.icon} />
                <Typography variant="body1" sx={marketingTypographyStyles.featureText}>
                  Fast & Reliable Booking
                </Typography>
              </Box>
              
              <Box sx={featureListStyles.item}>
                <SecurityOutlined sx={featureListStyles.icon} />
                <Typography variant="body1" sx={marketingTypographyStyles.featureText}>
                  Secure Payment Processing
                </Typography>
              </Box>
              
              <Box sx={featureListStyles.item}>
                <Speed sx={featureListStyles.icon} />
                <Typography variant="body1" sx={marketingTypographyStyles.featureText}>
                  AI-Powered Assistance
                </Typography>
              </Box>
              
              <Box sx={featureListStyles.item}>
                <Support sx={featureListStyles.icon} />
                <Typography variant="body1" sx={marketingTypographyStyles.featureText}>
                  24/7 Customer Support
                </Typography>
              </Box>
            </Stack>

            <Box sx={{ mt: 4, display: 'flex', alignItems: 'center', gap: 1.5 }}>
              <CheckCircleOutline sx={{ color: 'hsl(122, 39%, 75%)', fontSize: 20 }} />
              <Typography variant="body1" sx={marketingTypographyStyles.trustText}>
                Trusted by thousands of travelers
              </Typography>
            </Box>
          </Grid>

          {/* Right Side - Login Form */}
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
                  Sign In
                </Typography>
                <Typography {...authTypographyStyles.pageSubtitle}>
                  Welcome back! Please enter your details.
                </Typography>

                {generalError && (
                  <Alert severity="error" sx={{ mb: 3, borderRadius: 2 }}>
                    {generalError}
                  </Alert>
                )}

                <Box component="form" onSubmit={handleSubmit}>
                  <TextField
                    fullWidth
                    label="Email Address"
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
                    helperText={errors.password}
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
                    disabled={isLoading}
                    sx={formButtonStyles.primary}
                  >
                    {isLoading ? 'Signing In...' : 'Sign In'}
                  </Button>

                  <Typography {...authTypographyStyles.navigationText}>
                    Don't have an account?{' '}
                    <Link
                      component="button"
                      variant="body2"
                      onClick={() => navigate('/signup')}
                      sx={formUtilityStyles.navigationLink}
                    >
                      Create account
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

export default LoginForm;
