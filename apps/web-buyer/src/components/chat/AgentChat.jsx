import React, { useState, useRef, useEffect } from 'react';
import { sendChatMessage } from '../../services/apiClient';
import ReactMarkdown from 'react-markdown'; // <-- NEW: Import ReactMarkdown
import remarkGfm from 'remark-gfm';          // <-- NEW: Import the GFM plugin
import './AgentChat.css';

export const AgentChat = () => {
  const [messages, setMessages] = useState([
    { role: 'model', text: 'Hello! I am your train booking assistant. How can I help you today?' }
  ]);
  const [inputValue, setInputValue] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [conversationId, setConversationId] = useState(null);
  const messagesEndRef = useRef(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSendMessage = async (e) => {
    e.preventDefault();
    const userMessage = inputValue.trim();
    if (!userMessage || isLoading) return;

    setMessages(prev => [...prev, { role: 'user', text: userMessage }]);
    setInputValue('');
    setIsLoading(true);

    try {
      const response = await sendChatMessage(userMessage, conversationId);
      setMessages(prev => [...prev, { role: 'model', text: response.response }]);
      setConversationId(response.conversationId);
    } catch (error) {
      const errorMessage = error.response?.data?.error || 'Sorry, I encountered an error. Please try again.';
      setMessages(prev => [...prev, { role: 'model', text: errorMessage, isError: true }]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="agent-chat-container">
      <div className="chat-window">
        {messages.map((msg, index) => (
          <div key={index} className={`chat-message ${msg.role} ${msg.isError ? 'error' : ''}`}>
            {/* --- MODIFIED: Use ReactMarkdown for model responses --- */}
            {msg.role === 'model' ? (
              <ReactMarkdown remarkPlugins={[remarkGfm]}>
                {msg.text}
              </ReactMarkdown>
            ) : (
              // User messages are still rendered as plain text
              <p>{msg.text}</p> 
            )}
          </div>
        ))}
        {isLoading && (
          <div className="chat-message model">
            <div className="typing-indicator">
              <span></span><span></span><span></span>
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>
      <form onSubmit={handleSendMessage} className="chat-input-form">
        <input
          type="text"
          value={inputValue}
          onChange={(e) => setInputValue(e.target.value)}
          placeholder="e.g., 'Find the fastest train from NDLS to CNB tomorrow'"
          disabled={isLoading}
        />
        <button type="submit" disabled={isLoading || !inputValue}>
          Send
        </button>
      </form>
    </div>
  );
};