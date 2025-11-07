import React from 'react';
import { AuthProvider } from '../context/AuthContext';
import SignupForm from '../components/auth/SignupForm';

export const SignupPage = () => {
  return (
    <AuthProvider>
      <SignupForm />
    </AuthProvider>
  );
};
