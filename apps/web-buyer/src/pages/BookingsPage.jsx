import React from 'react';
import { UserBookings } from '../components/bookings/UserBookings';
import './BookingsPage.css';

export const BookingsPage = () => {
  return (
    <div className="bookings-page">
      <div className="page-header">
        <h1>My Bookings</h1>
        <p>Manage your train reservations</p>
      </div>
      <div className="bookings-content">
        <UserBookings />
      </div>
    </div>
  );
};
