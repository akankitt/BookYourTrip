import React, { useState, useEffect } from 'react';
import { 
  Container,
  Grid,
  Box, 
  Typography, 
  Card, 
  CardContent, 
  TextField, 
  Button, 
  Avatar, 
  Divider,
  Paper,
  List,
  ListItem,
  ListItemIcon,
  ListItemText,
  Switch,
  FormControlLabel,
  Alert,
  Chip,
  IconButton
} from '@mui/material';
import { 
  Person, 
  Email, 
  Business, 
  Phone, 
  Edit, 
  Save, 
  Cancel,
  AccountCircle,
  Security,
  Notifications,
  Settings,
  Verified,
  CameraAlt
} from '@mui/icons-material';
import { useAuth } from '../context/AuthContext';
import PageHeader from '../components/common/PageHeader';
import toast from 'react-hot-toast';

const ProfilePage = () => {
  const { user } = useAuth();
  const [isEditing, setIsEditing] = useState(false);
  const [formData, setFormData] = useState({
    name: user?.name || '',
    email: user?.email || '',
    company: user?.company || '',
    phone: user?.phone || '',
    bio: user?.bio || ''
  });
  const [notifications, setNotifications] = useState({
    emailNotifications: user?.preferences?.emailNotifications ?? false,
    smsNotifications: user?.preferences?.smsNotifications ?? false,
    systemAlerts: user?.preferences?.systemAlerts ?? false
  });

  // Sync form data and notifications when user data changes
  useEffect(() => {
    if (user) {
      setFormData({
        name: user.name || '',
        email: user.email || '',
        company: user.company || '',
        phone: user.phone || '',
        bio: user.bio || ''
      });
      setNotifications({
        emailNotifications: user.preferences?.emailNotifications ?? false,
        smsNotifications: user.preferences?.smsNotifications ?? false,
        systemAlerts: user.preferences?.systemAlerts ?? false
      });
    }
  }, [user]);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleNotificationChange = async (setting) => {
    const newNotifications = {
      ...notifications,
      [setting]: !notifications[setting]
    };
    setNotifications(newNotifications);
    
    try {
      // TODO: Implement notification preferences update API call
      toast.success('Notification preferences updated');
    } catch (error) {
      toast.error('Failed to update notification preferences');
      // Revert the change on error
      setNotifications(notifications);
    }
  };

  const handleSave = async () => {
    try {
      // TODO: Implement profile update API call
      toast.success('Profile updated successfully');
      setIsEditing(false);
    } catch (error) {
      toast.error('Failed to update profile');
    }
  };

  const handleCancel = () => {
    setFormData({
      name: user?.name || '',
      email: user?.email || '',
      company: user?.company || '',
      phone: user?.phone || '',
      bio: user?.bio || ''
    });
    setIsEditing(false);
  };

  return (
    <Container maxWidth="xl" sx={{ py: 4 }}>
      <PageHeader
        title="Profile Settings"
        subtitle="Manage your account information and preferences"
        actions={
          !isEditing ? (
            <Button 
              variant="contained" 
              startIcon={<Edit />}
              onClick={() => setIsEditing(true)}
              sx={{
                background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                '&:hover': {
                  background: 'linear-gradient(135deg, #5a6fd8 0%, #6a4190 100%)',
                }
              }}
            >
              Edit Profile
            </Button>
          ) : (
            <Box display="flex" gap={1}>
              <Button 
                variant="contained" 
                startIcon={<Save />}
                onClick={handleSave}
                sx={{
                  background: 'linear-gradient(135deg, #4caf50 0%, #45a049 100%)',
                }}
              >
                Save Changes
              </Button>
              <Button 
                variant="outlined" 
                startIcon={<Cancel />}
                onClick={handleCancel}
              >
                Cancel
              </Button>
            </Box>
          )
        }
      />

      <Grid container spacing={3}>
        {/* Profile Information */}
        <Grid item xs={12} md={8}>
          <Paper 
            sx={{ 
              p: 3,
              background: 'linear-gradient(135deg, rgba(102, 126, 234, 0.05) 0%, rgba(118, 75, 162, 0.05) 100%)',
              border: '1px solid rgba(102, 126, 234, 0.1)'
            }}
          >
            {/* Profile Header */}
            <Box display="flex" alignItems="center" mb={4}>
              <Box position="relative">
                <Avatar 
                  sx={{ 
                    width: 100, 
                    height: 100, 
                    background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                    fontSize: '2.5rem',
                    mr: 3
                  }}
                >
                  {user?.name?.charAt(0)?.toUpperCase() || 'U'}
                </Avatar>
                {isEditing && (
                  <IconButton
                    sx={{
                      position: 'absolute',
                      bottom: 0,
                      right: 12,
                      bgcolor: 'white',
                      boxShadow: 2,
                      '&:hover': { bgcolor: 'grey.100' }
                    }}
                    size="small"
                  >
                    <CameraAlt fontSize="small" />
                  </IconButton>
                )}
              </Box>
              <Box>
                <Box display="flex" alignItems="center" gap={1} mb={1}>
                  <Typography variant="h4" fontWeight={600}>
                    {user?.name || 'User Name'}
                  </Typography>
                  <Chip 
                    icon={<Verified />}
                    label="Verified" 
                    color="success" 
                    size="small"
                  />
                </Box>
                <Typography variant="h6" color="text.secondary" gutterBottom>
                  {user?.role || 'Service Provider'}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Member since {user?.createdAt ? new Date(user.createdAt).getFullYear() : new Date().getFullYear()}
                </Typography>
              </Box>
            </Box>

            <Divider sx={{ mb: 3 }} />

            {/* Personal Information Form */}
            <Typography variant="h6" gutterBottom sx={{ fontWeight: 600, mb: 3 }}>
              Personal Information
            </Typography>
            
            <Grid container spacing={3}>
              <Grid item xs={12} md={6}>
                <TextField
                  fullWidth
                  label="Full Name"
                  name="name"
                  value={formData.name}
                  onChange={handleInputChange}
                  disabled={!isEditing}
                  InputProps={{
                    startAdornment: <Person sx={{ mr: 1, color: 'text.secondary' }} />
                  }}
                  sx={{ mb: 2 }}
                />
              </Grid>
              <Grid item xs={12} md={6}>
                <TextField
                  fullWidth
                  label="Email Address"
                  name="email"
                  type="email"
                  value={formData.email}
                  onChange={handleInputChange}
                  disabled={!isEditing}
                  InputProps={{
                    startAdornment: <Email sx={{ mr: 1, color: 'text.secondary' }} />
                  }}
                  sx={{ mb: 2 }}
                />
              </Grid>
              <Grid item xs={12} md={6}>                  <TextField
                    fullWidth
                    label="Company Name"
                    name="company"
                    value={formData.company}
                    onChange={handleInputChange}
                    disabled={!isEditing}
                    placeholder="Enter your company name"
                    InputProps={{
                      startAdornment: <Business sx={{ mr: 1, color: 'text.secondary' }} />
                    }}
                    sx={{ mb: 2 }}
                  />
              </Grid>
              <Grid item xs={12} md={6}>
                <TextField
                  fullWidth
                  label="Phone Number"
                  name="phone"
                  value={formData.phone}
                  onChange={handleInputChange}
                  disabled={!isEditing}
                  InputProps={{
                    startAdornment: <Phone sx={{ mr: 1, color: 'text.secondary' }} />
                  }}
                  sx={{ mb: 2 }}
                />
              </Grid>
              <Grid item xs={12}>
                <TextField
                  fullWidth
                  label="Bio"
                  name="bio"
                  multiline
                  rows={3}
                  value={formData.bio}
                  onChange={handleInputChange}
                  disabled={!isEditing}
                  placeholder="Tell us about yourself and your services"
                  sx={{ mb: 2 }}
                />
              </Grid>
            </Grid>
          </Paper>
        </Grid>

        {/* Settings & Quick Actions */}
        <Grid item xs={12} md={4}>
          {/* Account Settings */}
          <Paper sx={{ p: 3, mb: 3 }}>
            <Typography variant="h6" gutterBottom sx={{ fontWeight: 600 }}>
              Account Settings
            </Typography>
            <List dense>
              <ListItem>
                <ListItemIcon>
                  <AccountCircle color="primary" />
                </ListItemIcon>
                <ListItemText 
                  primary="Account Information" 
                  secondary="Update your personal details"
                />
              </ListItem>
              <ListItem>
                <ListItemIcon>
                  <Security color="primary" />
                </ListItemIcon>
                <ListItemText 
                  primary="Security Settings" 
                  secondary="Change password and security"
                />
              </ListItem>
              <ListItem>
                <ListItemIcon>
                  <Settings color="primary" />
                </ListItemIcon>
                <ListItemText 
                  primary="App Preferences" 
                  secondary="Customize your experience"
                />
              </ListItem>
            </List>
          </Paper>

          {/* Notification Settings */}
          <Paper sx={{ p: 3, mb: 3 }}>
            <Typography variant="h6" gutterBottom sx={{ fontWeight: 600 }}>
              Notification Preferences
            </Typography>
            <Box>
              <FormControlLabel
                control={
                  <Switch 
                    checked={notifications.emailNotifications}
                    onChange={() => handleNotificationChange('emailNotifications')}
                    color="primary"
                  />
                }
                label="Email Notifications"
                sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}
              />
              <FormControlLabel
                control={
                  <Switch 
                    checked={notifications.smsNotifications}
                    onChange={() => handleNotificationChange('smsNotifications')}
                    color="primary"
                  />
                }
                label="SMS Notifications"
                sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}
              />
              <FormControlLabel
                control={
                  <Switch 
                    checked={notifications.systemAlerts}
                    onChange={() => handleNotificationChange('systemAlerts')}
                    color="primary"
                  />
                }
                label="System Alerts"
                sx={{ display: 'flex', justifyContent: 'space-between' }}
              />
            </Box>
          </Paper>

          {/* Account Summary */}
          <Paper sx={{ p: 3 }}>
            <Typography variant="h6" gutterBottom sx={{ fontWeight: 600 }}>
              Account Summary
            </Typography>
            <Box>
              <Box mb={2}>
                <Typography variant="body2" color="text.secondary" gutterBottom>
                  Account Type
                </Typography>
                <Chip 
                  label={user?.accountType || "Service Provider"} 
                  color="primary" 
                  variant="outlined"
                />
              </Box>
              
              <Box mb={2}>
                <Typography variant="body2" color="text.secondary" gutterBottom>
                  Status
                </Typography>
                <Chip 
                  label={user?.status || "Active"} 
                  color={user?.status === 'Active' || !user?.status ? "success" : "warning"}
                />
              </Box>

              <Box>
                <Typography variant="body2" color="text.secondary" gutterBottom>
                  Member Since
                </Typography>
                <Typography variant="body1">
                  {user?.createdAt ? new Date(user.createdAt).toLocaleDateString('en-US', { 
                    year: 'numeric', 
                    month: 'long' 
                  }) : 'Recently joined'}
                </Typography>
              </Box>
            </Box>
          </Paper>
        </Grid>
      </Grid>
    </Container>
  );
};

export default ProfilePage;
