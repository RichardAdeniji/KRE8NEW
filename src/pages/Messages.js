import React, { useState, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { toast } from 'react-toastify';
import { useUser } from '../context/UserContext';
import { buildApiUrl } from '../utils/api';
import Navbar from '../components/Navbar';
import './Messages.css';

const Messages = () => {
  const { user: currentUser, isAuthenticated } = useUser();
  const [searchParams] = useSearchParams();
  const [conversations, setConversations] = useState([]);
  const [selectedConversation, setSelectedConversation] = useState(null);
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isSendingMessage, setIsSendingMessage] = useState(false);
  const messagesEndRef = React.createRef();
  const pollingIntervalRef = React.useRef(null);

  useEffect(() => {
    if (!isAuthenticated) {
      toast.warning('Please log in to view messages');
      return;
    }
    fetchConversations();
  }, [isAuthenticated]);

  useEffect(() => {
    if (selectedConversation) {
      fetchMessages(selectedConversation.id);
    }
  }, [selectedConversation]);

  // Handle refresh parameter to force message reload
  useEffect(() => {
    const shouldRefresh = searchParams.get('refresh');
    if (shouldRefresh === 'true' && selectedConversation) {
      fetchMessages(selectedConversation.id);
      // Remove refresh parameter from URL
      const newSearchParams = new URLSearchParams(searchParams);
      newSearchParams.delete('refresh');
      window.history.replaceState(null, '', `/messages?${newSearchParams.toString()}`);
    }
  }, [searchParams, selectedConversation]);

  // Poll for new messages when conversation is selected
  useEffect(() => {
    if (selectedConversation) {
      // Start polling every 3 seconds
      pollingIntervalRef.current = setInterval(() => {
        fetchMessages(selectedConversation.id);
      }, 3000);

      return () => {
        // Cleanup polling when conversation changes or component unmounts
        if (pollingIntervalRef.current) {
          clearInterval(pollingIntervalRef.current);
        }
      };
    }
  }, [selectedConversation]);

  // Cleanup polling on component unmount
  useEffect(() => {
    return () => {
      if (pollingIntervalRef.current) {
        clearInterval(pollingIntervalRef.current);
      }
    };
  }, []);

  // Handle URL parameters for auto-selecting conversation
  useEffect(() => {
    const conversationId = searchParams.get('conversation');
    const participantId = searchParams.get('participant');
    
    if (conversationId && conversations.length > 0) {
      const conversation = conversations.find(c => c.id === conversationId);
      if (conversation) {
        setSelectedConversation(conversation);
      }
    } else if (participantId && conversations.length > 0) {
      const conversation = conversations.find(c => 
        c.participants?.some(p => p.userId === participantId)
      );
      if (conversation) {
        setSelectedConversation(conversation);
      }
    }
  }, [searchParams, conversations]);

  // Also check URL parameters when conversations are loaded
  useEffect(() => {
    if (!isLoading && conversations.length > 0) {
      const conversationId = searchParams.get('conversation');
      const participantId = searchParams.get('participant');
      
      if (conversationId) {
        const conversation = conversations.find(c => c.id === conversationId);
        if (conversation) {
          setSelectedConversation(conversation);
        }
      } else if (participantId) {
        const conversation = conversations.find(c => 
          c.participants?.some(p => p.userId === participantId)
        );
        if (conversation) {
          setSelectedConversation(conversation);
        }
      }
    }
  }, [searchParams, isLoading, conversations]);

  const fetchConversations = async () => {
    try {
      setIsLoading(true);
      const token = localStorage.getItem('kre8_token');
      const response = await fetch(buildApiUrl('/messages/conversations'), {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (response.ok) {
        const data = await response.json();
        setConversations(data.conversations || []);
      } else {
        console.error('Failed to fetch conversations');
        setConversations([]);
      }
    } catch (error) {
      console.error('Error fetching conversations:', error);
      setConversations([]);
    } finally {
      setIsLoading(false);
    }
  };

  const fetchMessages = async (conversationId) => {
    try {
      console.log('Fetching messages for conversation:', conversationId);
      const token = localStorage.getItem('kre8_token');
      console.log('Messages fetch token exists:', !!token);
      
      const response = await fetch(buildApiUrl(`/messages/conversations/${conversationId}/messages`), {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      console.log('Fetch messages response status:', response.status);
      
      if (response.ok) {
        const data = await response.json();
        console.log('Messages data received:', data);
        const newMessages = data.messages || [];
        
        // Check if there are new messages (not sent by current user)
        const otherUserMessages = newMessages.filter(msg => msg.senderId !== currentUser?.id);
        const currentOtherUserMessages = messages.filter(msg => msg.senderId !== currentUser?.id);
        
        // If there are more messages from other users now, show notification
        if (otherUserMessages.length > currentOtherUserMessages.length && messages.length > 0) {
          const latestMessage = otherUserMessages[otherUserMessages.length - 1];
          toast.info(`📩 New message from ${latestMessage.sender?.fullName || 'someone'}`);
        }
        
        setMessages(newMessages);
        console.log('Messages set:', newMessages.length, 'messages');
      } else {
        const errorText = await response.text();
        console.error('Failed to fetch messages - status:', response.status);
        console.error('Failed to fetch messages - response:', errorText);
        setMessages([]);
      }
    } catch (error) {
      console.error('Error fetching messages:', error);
      setMessages([]);
    }
  };

  const sendMessage = async (e) => {
    e.preventDefault();
    if (!newMessage.trim() || !selectedConversation) return;

    try {
      setIsSendingMessage(true);
      const token = localStorage.getItem('kre8_token');
      const response = await fetch(buildApiUrl(`/messages/conversations/${selectedConversation.id}/messages`), {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          content: newMessage.trim()
        })
      });

      if (response.ok) {
        const data = await response.json();
        setMessages(prev => [...prev, data.message]);
        setNewMessage('');
        
        // Update conversation last message
        setConversations(prev => prev.map(conv => 
          conv.id === selectedConversation.id 
            ? { ...conv, lastMessage: data.message.content, lastMessageTime: data.message.createdAt }
            : conv
        ));
      } else {
        toast.error('Failed to send message');
      }
    } catch (error) {
      console.error('Error sending message:', error);
      toast.error('Network error. Please try again.');
    } finally {
      setIsSendingMessage(false);
    }
  };

  const formatTime = (dateString) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffInHours = Math.floor((now - date) / (1000 * 60 * 60));
    
    if (diffInHours < 1) {
      const diffInMinutes = Math.floor((now - date) / (1000 * 60));
      return diffInMinutes < 1 ? 'Just now' : `${diffInMinutes}m ago`;
    } else if (diffInHours < 24) {
      return `${diffInHours}h ago`;
    } else if (diffInHours < 48) {
      return 'Yesterday';
    } else {
      return date.toLocaleDateString();
    }
  };

  if (!isAuthenticated) {
    return (
      <div className="messages-page">
        <Navbar />
        <div className="messages-container">
          <div className="messages-auth-required">
            <div className="auth-required-content">
              <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/>
              </svg>
              <h2>Sign In Required</h2>
              <p>Please log in to access your messages</p>
              <Link to="/login" className="login-button">Sign In</Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="messages-page">
      <Navbar />
      
      <div className="messages-container">
        {/* Conversations List */}
        {!selectedConversation ? (
          <div className="conversations-list">
            <div className="conversations-header">
              <h2>Messages</h2>
              <button className="new-message-btn">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <line x1="12" y1="5" x2="12" y2="19"/>
                  <line x1="5" y1="12" x2="19" y2="12"/>
                </svg>
                New Message
              </button>
            </div>
            
            {isLoading ? (
              <div className="loading-conversations">
                <div className="loading-spinner"></div>
                <p>Loading conversations...</p>
              </div>
            ) : conversations.length === 0 ? (
              <div className="no-conversations">
                <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="#666" strokeWidth="2">
                  <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/>
                </svg>
                <h3>No conversations yet</h3>
                <p>Start messaging people to see your conversations here</p>
              </div>
            ) : (
              <div className="conversations-items">
                {conversations.map((conversation) => {
                  const otherParticipant = conversation.participants?.find(p => p.userId !== currentUser?.id);
                  const lastMessage = conversation.lastMessage;
                  
                  return (
                    <div 
                      key={conversation.id}
                      className="conversation-item"
                      onClick={() => setSelectedConversation(conversation)}
                    >
                      <div className="conversation-avatar">
                        <img 
                          src={otherParticipant?.user?.avatar || '/default-avatar.png'} 
                          alt={otherParticipant?.user?.fullName}
                        />
                        <div className="online-indicator"></div>
                      </div>
                      
                      <div className="conversation-content">
                        <div className="conversation-header-info">
                          <h3>{otherParticipant?.user?.fullName}</h3>
                          <span className="conversation-time">
                            {lastMessage?.createdAt ? 
                              new Date(lastMessage.createdAt).toLocaleDateString([], { month: 'short', day: 'numeric' }) : 
                              ''
                            }
                          </span>
                        </div>
                        
                        <div className="conversation-preview">
                          <p className="last-message">
                            {lastMessage ? 
                              (lastMessage.senderId === currentUser?.id ? `You: ${lastMessage.content}` : lastMessage.content) : 
                              'No messages yet'
                            }
                          </p>
                        </div>
                      </div>
                      
                      {conversation.unreadCount > 0 && (
                        <div className="unread-badge">
                          {conversation.unreadCount}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        ) : (
          /* Chat Area */
          <div className="chat-area">
            <div className="chat-header">
              <button 
                className="back-btn"
                onClick={() => setSelectedConversation(null)}
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <line x1="19" y1="12" x2="5" y2="12"/>
                  <polyline points="12 19 5 12 12 5"/>
                </svg>
              </button>
              
              <div className="chat-participant">
                <div className="participant-avatar">
                  <img 
                    src={selectedConversation.participants?.find(p => p.userId !== currentUser?.id)?.user?.avatar || '/default-avatar.png'} 
                    alt={selectedConversation.participants?.find(p => p.userId !== currentUser?.id)?.user?.fullName}
                  />
                </div>
                <div className="participant-info">
                  <h3>{selectedConversation.participants?.find(p => p.userId !== currentUser?.id)?.user?.fullName}</h3>
                  <p className="participant-status">Active now</p>
                </div>
              </div>
              <button className="chat-options-btn">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <circle cx="12" cy="12" r="1"/>
                  <circle cx="12" cy="5" r="1"/>
                  <circle cx="12" cy="19" r="1"/>
                </svg>
              </button>
            </div>

            <div className="chat-messages">
              {messages.map((message) => (
                <div key={message.id} className={`message ${message.senderId === currentUser?.id ? 'sent' : 'received'}`}>
                  <div className="message-content">
                    <p>{message.content}</p>
                    <span className="message-time">
                      {new Date(message.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                </div>
              ))}
              <div ref={messagesEndRef} />
            </div>

            <form onSubmit={sendMessage} className="message-input-form">
              <div className="message-input-container">
                <input
                  type="text"
                  value={newMessage}
                  onChange={(e) => setNewMessage(e.target.value)}
                  placeholder="Type a message..."
                  className="message-input"
                  disabled={isSendingMessage}
                />
                <button 
                  type="submit" 
                  className="send-button"
                  disabled={!newMessage.trim() || isSendingMessage}
                >
                  {isSendingMessage ? (
                    <div className="sending-spinner"></div>
                  ) : (
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <line x1="22" y1="2" x2="11" y2="13"/>
                      <polygon points="22 2 15 22 11 13 2 9 22 2"/>
                    </svg>
                  )}
                </button>
              </div>
            </form>
          </div>
        )}
      </div>
    </div>
  );
};

export default Messages;
