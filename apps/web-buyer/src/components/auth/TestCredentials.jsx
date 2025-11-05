import React from 'react';
import './TestCredentials.css';

export const TestCredentials = () => {
  return (
    <div className="test-credentials">
      <h4>🧪 Test Credentials (Development)</h4>
      <p><strong>Email:</strong> <code>buyer@test.com</code></p>
      <p><strong>Password:</strong> <code>test123</code></p>
      <p><em>Note: These work when backend services are running</em></p>
    </div>
  );
};
