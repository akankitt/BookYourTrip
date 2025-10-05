import React, { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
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
  Google,
  Facebook,
  Twitter,
  GitHub,
  Train,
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
  trustBadgeStyles,
  formFieldStyles,
  formButtonStyles,
  socialButtonsStyles,
  formUtilityStyles,
  authTypographyStyles,
} from '../../styles/auth';

const LoginForm = () => {
  const [formData, setFormData] = useState({ email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [generalError, setGeneralError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  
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

  if (isLoading) {
    return <LoadingSpinner message="Signing you in..." />;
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
              Welcome Back to{' '}
              <Box component="span" sx={marketingTypographyStyles.brandText}>
                RailConnect
              </Box>
            </Typography>
            
            <Typography variant="h6" sx={marketingTypographyStyles.subtitle}>
              Access your train provider dashboard and manage your railway operations 
              with our comprehensive platform. Streamline schedules, track bookings, 
              and grow your business efficiently.
            </Typography>

            <Stack {...featureListStyles.container}>
              <Box sx={featureListStyles.item}>
                <CheckCircleOutline sx={featureListStyles.icon} />
                <Typography variant="body1" sx={marketingTypographyStyles.featureText}>
                  Real-time schedule management
                </Typography>
              </Box>
              
              <Box sx={featureListStyles.item}>
                <SecurityOutlined sx={featureListStyles.icon} />
                <Typography variant="body1" sx={marketingTypographyStyles.featureText}>
                  Secure and reliable platform
                </Typography>
              </Box>
              
              <Box sx={featureListStyles.item}>
                <Speed sx={featureListStyles.icon} />
                <Typography variant="body1" sx={marketingTypographyStyles.featureText}>
                  Advanced analytics dashboard
                </Typography>
              </Box>
              
              <Box sx={featureListStyles.item}>
                <Support sx={featureListStyles.icon} />
                <Typography variant="body1" sx={marketingTypographyStyles.featureText}>
                  24/7 customer support
                </Typography>
              </Box>
            </Stack>

            <Box sx={trustBadgeStyles}>
              <Train sx={trustBadgeStyles.trainIcon} />
              <Typography variant="body1" sx={marketingTypographyStyles.trustText}>
                Trusted by railway providers nationwide
              </Typography>
            </Box>
          </Grid>

          {/* Right Side - Login Form */}
          <Grid item xs={12} md={6} sx={authGridStyles.rightColumn}>
            <Card sx={authCardStyles}>
              <CardContent sx={authCardContentStyles}>
                <Typography {...authTypographyStyles.pageTitle}>
                  Sign In
                </Typography>
                <Typography {...authTypographyStyles.pageSubtitle}>
                  Access your provider dashboard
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

                  <Box sx={formUtilityStyles.rememberMeContainer}>
                    <FormControlLabel
                      control={
                        <Checkbox
                          checked={rememberMe}
                          onChange={(e) => setRememberMe(e.target.checked)}
                          size="small"
                        />
                      }
                      label={<Typography {...authTypographyStyles.checkboxLabel}>Remember me</Typography>}
                    />
                    
                    <Link href="#" variant="body2" sx={formUtilityStyles.forgotPasswordLink}>
                      Forgot password?
                    </Link>
                  </Box>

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

                  <Divider sx={formUtilityStyles.divider}>
                    <Typography {...authTypographyStyles.dividerText}>
                      or sign in with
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