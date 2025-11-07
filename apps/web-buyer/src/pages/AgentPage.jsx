import React from 'react';
import { AgentChat } from '../components/chat/AgentChat';
import './AgentPage.css';

export const AgentPage = () => {
  return (
    <div className="agent-page">
      <div className="page-header">
        <h1>AI Assistant</h1>
        <p>Get help with your travel plans and bookings</p>
      </div>
      <div className="agent-content">
        <AgentChat />
      </div>
    </div>
  );
};
