import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { changeUserEmail, changeUserPassword, getMe } from '../../services/apiClient';
import './Profile.css';

export const Profile = () => {
  const { user, updateUser } = useAuth();
  
  const [activeForm, setActiveForm] = useState(null);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const handleToggleForm = (formName) => {
    setActiveForm(current => (current === formName ? null : formName));
    setError('');
    setSuccess('');
    setCurrentPassword('');
    setNewEmail('');
    setNewPassword('');
    setConfirmNewPassword('');
  };

  const handleChangeEmail = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    setError('');
    setSuccess('');

    try {
      await changeUserEmail({ newEmail, currentPassword });
      
      // Re-fetch the user data to get the latest version
      const freshUserData = await getMe();
      // Update the global context with the fresh data
      updateUser(freshUserData);
      
      setSuccess('Email updated successfully!');
      handleToggleForm('email'); // Close form on success
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to change email.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (newPassword !== confirmNewPassword) {
      setError('New passwords do not match.');
      return;
    }

    setIsLoading(true);
    setError('');
    setSuccess('');

    try {
      const response = await changeUserPassword({ currentPassword, newPassword });
      setSuccess(response.message || 'Password changed successfully!');
      handleToggleForm('password'); // Close form on success
    } catch (err) {
      // --- THIS BLOCK IS NOW CORRECTED ---
      setError(err.response?.data?.error || 'Failed to change password.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="profile-container">
      <h3>Your Profile</h3>
      
      <div className="profile-details card">
        <div><strong>Name:</strong><p>{user?.name}</p></div>
        <div><strong>Email:</strong><p>{user?.email}</p></div>
      </div>

      <div className="profile-actions">
        <button onClick={() => handleToggleForm('email')}>{activeForm === 'email' ? 'Cancel' : 'Change Email'}</button>
        <button onClick={() => handleToggleForm('password')}>{activeForm === 'password' ? 'Cancel' : 'Change Password'}</button>
      </div>

      {success && <p className="message success">{success}</p>}
      {error && <p className="message error">{error}</p>}

      {activeForm === 'email' && (
        <div className="update-form card">
          <h4>Change Your Email</h4>
          <form onSubmit={handleChangeEmail}>
            <div className="form-group"><label htmlFor="newEmail">New Email Address</label><input type="email" id="newEmail" value={newEmail} onChange={e => setNewEmail(e.target.value)} required /></div>
            <div className="form-group"><label htmlFor="currentPasswordEmail">Current Password (to confirm)</label><input type="password" id="currentPasswordEmail" value={currentPassword} onChange={e => setCurrentPassword(e.target.value)} required /></div>
            <button type="submit" disabled={isLoading}>{isLoading ? 'Updating...' : 'Update Email'}</button>
          </form>
        </div>
      )}

      {activeForm === 'password' && (
        <div className="update-form card">
          <h4>Change Your Password</h4>
          <form onSubmit={handleChangePassword}>
            <div className="form-group"><label htmlFor="currentPasswordPass">Current Password</label><input type="password" id="currentPasswordPass" value={currentPassword} onChange={e => setCurrentPassword(e.target.value)} required /></div>
            <div className="form-group"><label htmlFor="newPassword">New Password</label><input type="password" id="newPassword" value={newPassword} onChange={e => setNewPassword(e.target.value)} required /></div>
            <div className="form-group"><label htmlFor="confirmNewPassword">Confirm New Password</label><input type="password" id="confirmNewPassword" value={confirmNewPassword} onChange={e => setConfirmNewPassword(e.target.value)} required /></div>
            <button type="submit" disabled={isLoading}>{isLoading ? 'Updating...' : 'Update Password'}</button>
          </form>
        </div>
      )}
    </div>
  );
};