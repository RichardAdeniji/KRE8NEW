// Shared API client for both web and mobile platforms
// Handles authentication, error handling, and platform-specific storage

class ApiClient {
  constructor() {
    this.baseURL = this.getApiUrl();
    this.storage = this.getStorage();
  }

  getApiUrl() {
    // For web: use REACT_APP_API_URL environment variable
    // For mobile: will use EXPO_PUBLIC_API_URL
    const envApi = 
      process.env.REACT_APP_API_URL || 
      process.env.EXPO_PUBLIC_API_URL;

    if (envApi && envApi.trim().length > 0) {
      // Ensure envApi ends with /api to match backend mount
      if (!/\/?api\/?$/.test(envApi)) {
        return envApi.endsWith('/') ? `${envApi}api` : `${envApi}/api`;
      }
      return envApi;
    }

    // Fallback for local development
    return 'http://localhost:5000/api';
  }

  getStorage() {
    // Web uses localStorage, Mobile will use AsyncStorage
    if (typeof window !== 'undefined' && window.localStorage) {
      return {
        getItem: (key) => localStorage.getItem(key),
        setItem: (key, value) => localStorage.setItem(key, value),
        removeItem: (key) => localStorage.removeItem(key)
      };
    }
    
    // Mobile storage will be injected by platform-specific implementation
    return {
      getItem: () => null,
      setItem: () => {},
      removeItem: () => {}
    };
  }

  buildUrl(path) {
    if (!path.startsWith('/')) {
      return `${this.baseURL}/${path}`;
    }
    
    if (this.baseURL.endsWith('/')) {
      return `${this.baseURL.slice(0, -1)}${path}`;
    }
    
    return `${this.baseURL}${path}`;
  }

  async getAuthHeaders() {
    const token = await this.storage.getItem('kre8_token');
    const headers = {
      'Content-Type': 'application/json'
    };
    
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }
    
    return headers;
  }

  async request(endpoint, options = {}) {
    const url = this.buildUrl(endpoint);
    const headers = await this.getAuthHeaders();
    
    const config = {
      headers,
      ...options,
      headers: {
        ...headers,
        ...options.headers
      }
    };

    try {
      const response = await fetch(url, config);
      
      // Handle 401/403 authentication errors
      if (response.status === 401 || response.status === 403) {
        await this.storage.removeItem('kre8_token');
        throw new Error('Authentication failed. Please log in again.');
      }

      let data;
      const contentType = response.headers.get('content-type');
      
      if (contentType && contentType.includes('application/json')) {
        data = await response.json();
      } else {
        data = await response.text();
      }

      if (!response.ok) {
        throw new Error(data.message || `HTTP error! status: ${response.status}`);
      }

      return data;
    } catch (error) {
      console.error('API request failed:', error);
      throw error;
    }
  }

  // Authentication methods
  async login(email, password) {
    return this.request('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password })
    });
  }

  async adminLogin(email, password) {
    return this.request('/auth/admin/login', {
      method: 'POST',
      body: JSON.stringify({ email, password })
    });
  }

  async register(userData) {
    return this.request('/auth/register', {
      method: 'POST',
      body: JSON.stringify(userData)
    });
  }

  async getProfile() {
    return this.request('/users/profile');
  }

  async updateProfile(updates) {
    return this.request('/users/profile', {
      method: 'PUT',
      body: JSON.stringify(updates)
    });
  }

  // Gigs methods
  async getGigs(params = {}) {
    const queryString = new URLSearchParams(params).toString();
    const endpoint = queryString ? `/gigs?${queryString}` : '/gigs';
    return this.request(endpoint);
  }

  async getGig(id) {
    return this.request(`/gigs/${id}`);
  }

  async createGig(gigData) {
    return this.request('/gigs', {
      method: 'POST',
      body: JSON.stringify(gigData)
    });
  }

  async updateGig(id, updates) {
    return this.request(`/gigs/${id}`, {
      method: 'PUT',
      body: JSON.stringify(updates)
    });
  }

  async deleteGig(id) {
    return this.request(`/gigs/${id}`, {
      method: 'DELETE'
    });
  }

  async applyToGig(gigId, applicationData) {
    return this.request(`/gigs/${gigId}/apply`, {
      method: 'POST',
      body: JSON.stringify(applicationData)
    });
  }

  async getGigApplications(gigId) {
    return this.request(`/gigs/${gigId}/applications`);
  }

  async updateApplicationStatus(gigId, applicationId, status) {
    return this.request(`/gigs/${gigId}/applications/${applicationId}`, {
      method: 'PUT',
      body: JSON.stringify({ status })
    });
  }

  // Messaging methods
  async getConversations() {
    return this.request('/conversations');
  }

  async getConversation(id) {
    return this.request(`/conversations/${id}`);
  }

  async sendMessage(conversationId, message) {
    return this.request(`/conversations/${conversationId}/messages`, {
      method: 'POST',
      body: JSON.stringify(message)
    });
  }

  async getMessages(conversationId, page = 1) {
    return this.request(`/conversations/${conversationId}/messages?page=${page}`);
  }

  // Notifications
  async getNotifications() {
    return this.request('/notifications');
  }

  async markNotificationAsRead(notificationId) {
    return this.request(`/notifications/${notificationId}/read`, {
      method: 'PUT'
    });
  }

  // Users
  async getUserProfile(username) {
    return this.request(`/users/${username}`);
  }

  async searchUsers(query) {
    return this.request(`/users/search?q=${encodeURIComponent(query)}`);
  }
}

// Create singleton instance
const apiClient = new ApiClient();

export default apiClient;
export { ApiClient };
