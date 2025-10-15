import React, { useState, useEffect } from 'react';
import { 
  Container, Grid, Box, Typography, Paper, TextField, Button, Avatar, 
  Divider, List, ListItem, ListItemIcon, ListItemText, Chip, 
  Dialog, DialogTitle, DialogContent, DialogActions
} from '@mui/material';
import { 
  Person, Email, Business, Phone, Security, Verified 
} from '@mui/icons-material';
import { useAuth } from '../context/AuthContext';
import PageHeader from '../components/common/PageHeader';
import toast from 'react-hot-toast';

// Import the necessary API functions
import { 
  changeProviderEmail, 
  changeProviderPassword,
  getMe 
} from '../services/apiClient';


// A reusable dialog component for the email and password forms
const SecurityDialog = ({ open, onClose, type, onSubmit }) => {
    const [currentPassword, setCurrentPassword] = useState('');
    const [newValue, setNewValue] = useState('');
    const [confirmValue, setConfirmValue] = useState('');

    const handleSubmit = (e) => {
        e.preventDefault();
        if (type === 'password' && newValue !== confirmValue) {
            toast.error("New passwords do not match.");
            return;
        }
        onSubmit({ currentPassword, newValue });
    };
    
    // Clear state when the dialog is closed to avoid stale data
    const handleClose = () => {
        setCurrentPassword('');
        setNewValue('');
        setConfirmValue('');
        onClose();
    };

    return (
        <Dialog open={open} onClose={handleClose} maxWidth="sm" fullWidth>
            <DialogTitle>Change Your {type === 'email' ? 'Email' : 'Password'}</DialogTitle>
            <Box component="form" id={`security-form-${type}`} onSubmit={handleSubmit}>
                <DialogContent>
                    {type === 'email' && (
                        <TextField autoFocus margin="dense" label="New Email Address" type="email" fullWidth variant="outlined" value={newValue} onChange={(e) => setNewValue(e.target.value)} required />
                    )}
                    {type === 'password' && (
                        <>
                           <TextField autoFocus margin="dense" label="New Password" type="password" fullWidth variant="outlined" value={newValue} onChange={(e) => setNewValue(e.target.value)} required />
                           <TextField margin="dense" label="Confirm New Password" type="password" fullWidth variant="outlined" value={confirmValue} onChange={(e) => setConfirmValue(e.target.value)} required />
                        </>
                    )}
                    <TextField margin="dense" label="Current Password (to confirm)" type="password" fullWidth variant="outlined" value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} required sx={{ mt: 2 }} />
                </DialogContent>
                <DialogActions>
                    <Button onClick={handleClose}>Cancel</Button>
                    <Button type="submit" variant="contained">Update</Button>
                </DialogActions>
            </Box>
        </Dialog>
    );
};


const ProfilePage = () => {
  const { user, updateUser } = useAuth(); // Get updateUser from context
  const [dialogOpen, setDialogOpen] = useState(null); // 'email' or 'password'

  const handleChangeEmail = async ({ currentPassword, newValue }) => {
    const toastId = toast.loading('Updating email...');
    try {
        await changeProviderEmail({ newEmail: newValue, currentPassword });
        // On success, re-fetch user data to update the context
        const freshUser = await getMe();
        updateUser(freshUser);
        toast.success('Email updated successfully!', { id: toastId });
        setDialogOpen(null); // Close dialog
    } catch (error) {
        toast.error(error.response?.data?.error || 'Failed to update email', { id: toastId });
    }
  };
  
  const handleChangePassword = async ({ currentPassword, newValue }) => {
    const toastId = toast.loading('Updating password...');
    try {
        await changeProviderPassword({ newPassword: newValue, currentPassword });
        toast.success('Password updated successfully', { id: toastId });
        setDialogOpen(null); // Close dialog
    } catch (error) {
        toast.error(error.response?.data?.error || 'Failed to update password', { id: toastId });
    }
  };

  return (
    <Container maxWidth="lg" sx={{ py: 4 }}>
      <PageHeader
        title="Profile Settings"
        subtitle="Manage your account information and security"
      />

      <Grid container spacing={4}>
        {/* Profile Information (Read-Only) */}
        <Grid item xs={12} md={8}>
          <Paper sx={{ p: 3 }}>
            <Box display="flex" alignItems="center" mb={4}>
              <Avatar sx={{ width: 100, height: 100, bgcolor: 'primary.main', fontSize: '2.5rem', mr: 3 }}>
                {user?.name?.charAt(0)?.toUpperCase() || 'U'}
              </Avatar>
              <Box>
                <Box display="flex" alignItems="center" gap={1} mb={0.5}>
                  <Typography variant="h4" fontWeight={600}>{user?.name}</Typography>
                  <Chip icon={<Verified />} label="Verified" color="success" size="small" />
                </Box>
                <Typography variant="body1" color="text.secondary">{user?.email}</Typography>
              </Box>
            </Box>
            <Divider sx={{ mb: 3 }} />
            <Typography variant="h6" gutterBottom sx={{ fontWeight: 600, mb: 3 }}>
              Provider Information
            </Typography>
            <Grid container spacing={3}>
              <Grid item xs={12} md={6}><ListItem><ListItemIcon><Person/></ListItemIcon><ListItemText primary="Full Name" secondary={user?.name || 'Not set'} /></ListItem></Grid>
              <Grid item xs={12} md={6}><ListItem><ListItemIcon><Phone/></ListItemIcon><ListItemText primary="Phone" secondary={user?.phone || 'Not set'} /></ListItem></Grid>
              <Grid item xs={12}><ListItem><ListItemIcon><Email/></ListItemIcon><ListItemText primary="Email" secondary={user?.email || 'Not set'} /></ListItem></Grid>
            </Grid>
          </Paper>
        </Grid>

        {/* Security Settings */}
        <Grid item xs={12} md={4}>
          <Paper sx={{ p: 3 }}>
            <Typography variant="h6" gutterBottom sx={{ fontWeight: 600 }}>Security</Typography>
            <List dense>
              <ListItem button onClick={() => setDialogOpen('email')}>
                <ListItemIcon><Email color="primary" /></ListItemIcon>
                <ListItemText primary="Change Email" secondary="Update your login email address" />
              </ListItem>
              <ListItem button onClick={() => setDialogOpen('password')}>
                <ListItemIcon><Security color="primary" /></ListItemIcon>
                <ListItemText primary="Change Password" secondary="Update your account password" />
              </ListItem>
            </List>
          </Paper>
        </Grid>
      </Grid>
      
      {/* Render the Dialogs for Email and Password changes */}
      <SecurityDialog open={dialogOpen === 'email'} onClose={() => setDialogOpen(null)} type="email" onSubmit={handleChangeEmail} />
      <SecurityDialog open={dialogOpen === 'password'} onClose={() => setDialogOpen(null)} type="password" onSubmit={handleChangePassword} />
    </Container>
  );
};

export default ProfilePage;