import { useState, useEffect } from 'react';
import apiClient from '../api/client';

export const useConversations = () => {
  const [conversations, setConversations] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const fetchConversations = async () => {
    setLoading(true);
    setError(null);
    
    try {
      const data = await apiClient.getConversations();
      setConversations(data.conversations || data);
    } catch (error) {
      setError(error.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchConversations();
  }, []);

  return {
    conversations,
    loading,
    error,
    refetch: fetchConversations,
    setConversations
  };
};

export const useConversation = (conversationId) => {
  const [conversation, setConversation] = useState(null);
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);

  const fetchConversation = async () => {
    if (!conversationId) return;
    
    setLoading(true);
    setError(null);
    
    try {
      const data = await apiClient.getConversation(conversationId);
      setConversation(data.conversation || data);
    } catch (error) {
      setError(error.message);
    } finally {
      setLoading(false);
    }
  };

  const fetchMessages = async (pageNum = 1, append = false) => {
    if (!conversationId) return;
    
    if (!append) {
      setLoading(true);
    }
    setError(null);
    
    try {
      const data = await apiClient.getMessages(conversationId, pageNum);
      const newMessages = data.messages || data;
      
      if (append) {
        setMessages(prev => [...newMessages, ...prev]);
      } else {
        setMessages(newMessages);
      }
      
      setHasMore(newMessages.length > 0);
      setPage(pageNum);
    } catch (error) {
      setError(error.message);
    } finally {
      if (!append) {
        setLoading(false);
      }
    }
  };

  const loadMoreMessages = () => {
    if (hasMore && !loading) {
      fetchMessages(page + 1, true);
    }
  };

  useEffect(() => {
    if (conversationId) {
      fetchConversation();
      fetchMessages();
    }
  }, [conversationId]);

  return {
    conversation,
    messages,
    loading,
    error,
    hasMore,
    refetchConversation: fetchConversation,
    refetchMessages: fetchMessages,
    loadMoreMessages,
    setMessages
  };
};

export const useSendMessage = () => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const sendMessage = async (conversationId, messageData) => {
    setLoading(true);
    setError(null);
    
    try {
      const data = await apiClient.sendMessage(conversationId, messageData);
      return { success: true, message: data.message || data };
    } catch (error) {
      setError(error.message);
      return { success: false, message: error.message };
    } finally {
      setLoading(false);
    }
  };

  return {
    sendMessage,
    loading,
    error
  };
};

export const useRealTimeMessages = (conversationId) => {
  const [conversation, messages, loading, error, hasMore, refetchConversation, refetchMessages, loadMoreMessages, setMessages] = useConversation(conversationId);
  const { sendMessage, loading: sendingMessage, error: sendError } = useSendMessage();

  // This would be enhanced with WebSocket/Socket.io for real-time updates
  // For now, we'll use polling as a fallback
  
  const sendAndRefresh = async (messageData) => {
    const result = await sendMessage(conversationId, messageData);
    
    if (result.success) {
      // Refresh messages to get the latest
      setTimeout(() => {
        refetchMessages();
      }, 500);
    }
    
    return result;
  };

  return {
    conversation,
    messages,
    loading,
    sendingMessage,
    error: error || sendError,
    hasMore,
    sendMessage: sendAndRefresh,
    refetchConversation,
    refetchMessages,
    loadMoreMessages,
    setMessages
  };
};
