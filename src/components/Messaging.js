import React, { useState, useEffect, useRef } from 'react';
import { FaPaperPlane, FaUser, FaClock, FaComment } from 'react-icons/fa';
import { toast } from 'react-toastify';
import { useNotifications } from '../context/NotificationContext';
import { buildApiUrl } from '../utils/api';
import './Messaging.css';

const Messaging = ({ userId }) => {
  const { fetchNotifications } = useNotifications();
  const [conversations, setConversations] = useState([]);
  const [selectedConversation, setSelectedConversation] = useState(null);
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [sendingMessage, setSendingMessage] = useState(false);
  const messagesEndRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const fetchConversations = async () => {
    try {
      const token = localStorage.getItem('kre8_token');
      const response = await fetch(buildApiUrl('/messages/conversations'), {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (response.ok) {
        const data = await response.json();
        setConversations(data.conversations || []);
      } else {
        toast.error('Failed to load conversations');
      }
    } catch (error) {
      console.error('Error fetching conversations:', error);
      toast.error('Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const fetchMessages = async (conversationId) => {
    try {
      const token = localStorage.getItem('kre8_token');
      const response = await fetch(buildApiUrl(`/messages/conversations/${conversationId}/messages`), {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (response.ok) {
        const data = await response.json();
        setMessages(data.messages || []);
      } else {
        toast.error('Failed to load messages');
      }
    } catch (error) {
      console.error('Error fetching messages:', error);
      toast.error('Network error. Please try again.');
    }
  };

  const sendMessage = async () => {
    if (!newMessage.trim() || !selectedConversation) return;

    try {
      setSendingMessage(true);
      const token = localStorage.getItem('kre8_token');
      const response = await fetch(buildApiUrl(`/messages/conversations/${selectedConversation.id}/messages`), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          content: newMessage.trim(),
          messageType: 'text'
        })
      });

      if (response.ok) {
        const data = await response.json();
        setMessages(prev => [...prev, data.message]);
        setNewMessage('');
        // Refresh conversations to update last message
        fetchConversations();
        // Refresh notifications to show new message notification to recipient
        fetchNotifications();
      } else {
        const errorData = await response.json();
        toast.error(errorData.message || 'Failed to send message');
      }
    } catch (error) {
      console.error('Error sending message:', error);
      toast.error('Network error. Please try again.');
    } finally {
      setSendingMessage(false);
    }
  };

  const handleConversationSelect = (conversation) => {
    setSelectedConversation(conversation);
    fetchMessages(conversation.id);
  };

  const getOtherParticipant = (conversation) => {
    return conversation.participants.find(p => p.userId !== userId);
  };

  const getLastMessage = (conversation) => {
    return conversation.messages?.[0] || null;
  };

  const formatTimeAgo = (dateString) => {
    const now = new Date();
    const date = new Date(dateString);
    const diffInHours = Math.floor((now - date) / (1000 * 60 * 60));
    
    if (diffInHours < 1) return 'Just now';
    if (diffInHours < 24) return `${diffInHours}h ago`;
    const diffInDays = Math.floor(diffInHours / 24);
    return `${diffInDays}d ago`;
  };

  const formatMessageTime = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  useEffect(() => {
    fetchConversations();
  }, [userId]);

  if (loading) {
    return (
      <div className="messaging-container">
        <div className="loading-state">
          <div className="spinner"></div>
          <p>Loading conversations...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="messaging-container">
      <div className="messaging-header">
        <h2>Messages</h2>
        <p>Connect with other freelancers and entrepreneurs</p>
      </div>

      <div className="messaging-content">
        {/* Conversations List */}
        <div className="conversations-sidebar">
          <h3>Conversations</h3>
          {conversations.length === 0 ? (
            <div className="empty-state">
              <FaComment className="icon" />
              <p>No conversations yet</p>
              <span>Start a conversation by applying to a gig or messaging someone!</span>
            </div>
          ) : (
            <div className="conversations-list">
              {conversations.map(conversation => {
                const otherParticipant = getOtherParticipant(conversation);
                const lastMessage = getLastMessage(conversation);
                
                return (
                  <div
                    key={conversation.id}
                    className={`conversation-item ${selectedConversation?.id === conversation.id ? 'selected' : ''}`}
                    onClick={() => handleConversationSelect(conversation)}
                  >
                    <div className="conversation-avatar">
                      {otherParticipant?.user?.fullName?.charAt(0).toUpperCase() || 'U'}
                    </div>
                    <div className="conversation-details">
                      <div className="conversation-header">
                        <h4>{otherParticipant?.user?.fullName || 'Unknown User'}</h4>
                        <span className="conversation-time">
                          {lastMessage ? formatTimeAgo(lastMessage.createdAt) : formatTimeAgo(conversation.updatedAt)}
                        </span>
                      </div>
                      <div className="conversation-preview">
                        {conversation.gig && (
                          <span className="gig-context">Gig: {conversation.gig.title}</span>
                        )}
                        {lastMessage && (
                          <p className="last-message">
                            {lastMessage.senderId === userId ? 'You: ' : ''}
                            {lastMessage.content}
                          </p>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Messages Panel */}
        <div className="messages-panel">
          {!selectedConversation ? (
            <div className="no-conversation">
              <FaComment className="icon" />
              <h3>Select a conversation</h3>
              <p>Choose a conversation from the left to start messaging.</p>
            </div>
          ) : (
            <div className="messages-content">
              <div className="messages-header">
                <div className="conversation-info">
                  <div className="conversation-avatar">
                    {getOtherParticipant(selectedConversation)?.user?.fullName?.charAt(0).toUpperCase() || 'U'}
                  </div>
                  <div className="conversation-details">
                    <h3>{getOtherParticipant(selectedConversation)?.user?.fullName || 'Unknown User'}</h3>
                    <p>@{getOtherParticipant(selectedConversation)?.user?.username || 'unknown'}</p>
                  </div>
                </div>
                {selectedConversation.gig && (
                  <div className="gig-info">
                    <span className="gig-badge">Gig: {selectedConversation.gig.title}</span>
                  </div>
                )}
              </div>

              <div className="messages-list">
                {messages.length === 0 ? (
                  <div className="no-messages">
                    <FaComment className="icon" />
                    <p>No messages yet</p>
                    <span>Start the conversation!</span>
                  </div>
                ) : (
                  messages.map(message => (
                    <div
                      key={message.id}
                      className={`message-item ${message.senderId === userId ? 'sent' : 'received'}`}
                    >
                      <div className="message-content">
                        <p>{message.content}</p>
                        <span className="message-time">
                          <FaClock /> {formatMessageTime(message.createdAt)}
                        </span>
                      </div>
                    </div>
                  ))
                )}
                <div ref={messagesEndRef} />
              </div>

              <div className="message-input">
                <input
                  type="text"
                  value={newMessage}
                  onChange={(e) => setNewMessage(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && sendMessage()}
                  placeholder="Type your message..."
                  disabled={sendingMessage}
                />
                <button
                  onClick={sendMessage}
                  disabled={!newMessage.trim() || sendingMessage}
                  className="send-button"
                >
                  <FaPaperPlane />
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Messaging;
