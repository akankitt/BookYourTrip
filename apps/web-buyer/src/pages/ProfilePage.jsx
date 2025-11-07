import React from 'react';
import { Profile } from '../components/profile/Profile';
import './ProfilePage.css';

export const ProfilePage = () => {
  return (
    <div className="profile-page">
      <div className="page-header">
        <h1>Profile Settings</h1>
        <p>Manage your account information</p>
      </div>
      <div className="profile-content">
        <Profile />
      </div>
    </div>
  );
};
