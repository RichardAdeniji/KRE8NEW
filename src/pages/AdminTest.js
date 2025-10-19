import React, { useState, useEffect } from 'react';
import { useUser } from '../context/UserContext';
import { buildApiUrl } from '../utils/api';

const AdminTest = () => {
  const { user, isAuthenticated, loading, adminLogin } = useUser();
  const [testResults, setTestResults] = useState([]);
  const [email, setEmail] = useState('admin@kre8.com');
  const [password, setPassword] = useState('admin123');

  const addResult = (message, type = 'info') => {
    setTestResults(prev => [...prev, { message, type, timestamp: new Date().toLocaleTimeString() }]);
  };

  const testAdminLogin = async () => {
    addResult('Starting admin login test...', 'info');
    try {
      const result = await adminLogin(email, password);
      if (result.success) {
        addResult('Admin login successful!', 'success');
        addResult(`User role: ${result.user.role}`, 'info');
        addResult(`User ID: ${result.user.id}`, 'info');
      } else {
        addResult(`Admin login failed: ${result.message}`, 'error');
      }
    } catch (error) {
      addResult(`Admin login error: ${error.message}`, 'error');
    }
  };

  const testProfileFetch = async () => {
    addResult('Testing profile fetch...', 'info');
    try {
      const token = localStorage.getItem('kre8_token');
      if (!token) {
        addResult('No token found in localStorage', 'error');
        return;
      }
      
      addResult('Token found, fetching profile...', 'info');
      const response = await fetch(buildApiUrl('/users/profile'), {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      
      addResult(`Profile response status: ${response.status}`, 'info');
      
      if (response.ok) {
        const data = await response.json();
        addResult('Profile fetch successful!', 'success');
        addResult(`User role from profile: ${data.user.role}`, 'info');
      } else {
        const errorData = await response.json();
        addResult(`Profile fetch failed: ${errorData.message}`, 'error');
      }
    } catch (error) {
      addResult(`Profile fetch error: ${error.message}`, 'error');
    }
  };

  const clearResults = () => {
    setTestResults([]);
  };

  return (
    <div style={{ padding: '2rem', backgroundColor: '#0a0a0a', color: 'white', minHeight: '100vh' }}>
      <h1>Admin Login Debug Test</h1>
      
      <div style={{ marginBottom: '2rem' }}>
        <h2>Current State</h2>
        <p>Loading: {loading ? 'Yes' : 'No'}</p>
        <p>Authenticated: {isAuthenticated ? 'Yes' : 'No'}</p>
        <p>User: {user ? JSON.stringify(user, null, 2) : 'None'}</p>
        <p>Token: {localStorage.getItem('kre8_token') ? 'Exists' : 'None'}</p>
      </div>

      <div style={{ marginBottom: '2rem' }}>
        <h2>Test Admin Login</h2>
        <div style={{ marginBottom: '1rem' }}>
          <input
            type="email"
            placeholder="Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            style={{ marginRight: '1rem', padding: '0.5rem' }}
          />
          <input
            type="password"
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            style={{ marginRight: '1rem', padding: '0.5rem' }}
          />
          <button onClick={testAdminLogin} style={{ padding: '0.5rem 1rem', marginRight: '1rem' }}>
            Test Admin Login
          </button>
          <button onClick={testProfileFetch} style={{ padding: '0.5rem 1rem', marginRight: '1rem' }}>
            Test Profile Fetch
          </button>
          <button onClick={clearResults} style={{ padding: '0.5rem 1rem' }}>
            Clear Results
          </button>
        </div>
      </div>

      <div>
        <h2>Test Results</h2>
        <div style={{ backgroundColor: '#1a1a1a', padding: '1rem', borderRadius: '8px', maxHeight: '400px', overflowY: 'auto' }}>
          {testResults.map((result, index) => (
            <div key={index} style={{ 
              marginBottom: '0.5rem', 
              padding: '0.5rem',
              backgroundColor: result.type === 'error' ? '#ff4444' : result.type === 'success' ? '#44ff44' : '#4444ff',
              borderRadius: '4px',
              color: 'white'
            }}>
              <span style={{ fontSize: '0.8rem', opacity: 0.7 }}>[{result.timestamp}]</span> {result.message}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default AdminTest;
