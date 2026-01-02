import React, { useState, useEffect } from 'react';
import { toast } from 'react-toastify';
import { useUser } from '../context/UserContext';
import Navbar from '../components/Navbar';
import './MessageRequests.css';

const MessageRequests = () => {
  const { user: currentUser, isAuthenticated } = useUser();
  const [requests, setRequests] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [processingId, setProcessingId] = useState(null);

  useEffect(() => {
    if (!isAuthenticated) {
      toast.warning('Please log in to view message requests');
      return;
    }
    fetchMessageRequests();
  }, [isAuthenticated]);

  const fetchMessageRequests = async () => {
    try {
      setIsLoading(true);
      const token = localStorage.getItem('kre8_token');
      const response = await fetch('/api/messages/requests', {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (response.ok) {
        const data = await response.json();
        setRequests(data.messageRequests || []);
      } else {
        console.error('Failed to fetch message requests');
        setRequests([]);
      }
    } catch (error) {
      console.error('Error fetching message requests:', error);
      setRequests([]);
    } finally {
      setIsLoading(false);
    }
  };

  const acceptRequest = async (requestId) => {
    try {
      setProcessingId(requestId);
      const token = localStorage.getItem('kre8_token');
      const response = await fetch(`/api/messages/requests/${requestId}/accept`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      const data = await response.json();

      if (response.ok) {
        toast.success('Message request accepted!');
        // Remove from pending requests
        setRequests(prev => prev.filter(req => req.id !== requestId));
        // Navigate to the conversation
        window.location.href = `/messages?conversation=${data.conversation.id}`;
      } else {
        toast.error(data.message || 'Failed to accept request');
      }
    } catch (error) {
      console.error('Error accepting request:', error);
      toast.error('Network error. Please try again.');
    } finally {
      setProcessingId(null);
    }
  };

  const declineRequest = async (requestId) => {
    try {
      setProcessingId(requestId);
      const token = localStorage.getItem('kre8_token');
      const response = await fetch(`/api/messages/requests/${requestId}/decline`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (response.ok) {
        toast.success('Message request declined');
        // Remove from pending requests
        setRequests(prev => prev.filter(req => req.id !== requestId));
      } else {
        const data = await response.json();
        toast.error(data.message || 'Failed to decline request');
      }
    } catch (error) {
      console.error('Error declining request:', error);
      toast.error('Network error. Please try again.');
    } finally {
      setProcessingId(null);
    }
  };

  if (!isAuthenticated) {
    return (
      <div className="message-requests-page">
        <Navbar />
        <div className="requests-container">
          <div className="auth-required">
            <h2>Sign In Required</h2>
            <p>Please log in to view your message requests</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="message-requests-page">
      <Navbar />
      
      <div className="requests-container">
        <div className="requests-header">
          <h1>Message Requests</h1>
          <p className="requests-count">
            {requests.length} pending request{requests.length !== 1 ? 's' : ''}
          </p>
        </div>

        {isLoading ? (
          <div className="requests-loading">
            <div className="loading-spinner"></div>
            <p>Loading message requests...</p>
          </div>
        ) : requests.length === 0 ? (
          <div className="no-requests">
            <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="#666" strokeWidth="2">
              <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/>
            </svg>
            <h3>No message requests</h3>
            <p>When someone wants to message you, their request will appear here</p>
          </div>
        ) : (
          <div className="requests-list">
            {requests.map((request) => (
              <div key={request.id} className="request-card">
                <div className="request-sender">
                  <div className="sender-avatar">
                    <img 
                      src={request.sender.avatar || '/default-avatar.png'} 
                      alt={request.sender.fullName}
                    />
                  </div>
                  <div className="sender-info">
                    <h3>{request.sender.fullName}</h3>
                    <p className="sender-username">@{request.sender.username}</p>
                    <p className="sender-type">{request.sender.userType}</p>
                    {request.sender.primarySkill && (
                      <p className="sender-skill">{request.sender.primarySkill}</p>
                    )}
                  </div>
                </div>

                {request.message && (
                  <div className="request-message">
                    <p>"{request.message}"</p>
                  </div>
                )}

                <div className="request-actions">
                  <button 
                    className="accept-btn"
                    onClick={() => acceptRequest(request.id)}
                    disabled={processingId === request.id}
                  >
                    {processingId === request.id ? (
                      <div className="btn-spinner"></div>
                    ) : (
                      'Accept'
                    )}
                  </button>
                  <button 
                    className="decline-btn"
                    onClick={() => declineRequest(request.id)}
                    disabled={processingId === request.id}
                  >
                    {processingId === request.id ? (
                      <div className="btn-spinner"></div>
                    ) : (
                      'Decline'
                    )}
                  </button>
                </div>

                <div className="request-time">
                  {new Date(request.createdAt).toLocaleDateString()}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default MessageRequests;
