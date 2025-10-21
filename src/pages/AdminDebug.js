import React, { useState, useEffect } from 'react';
import { useUser } from '../context/UserContext';
import { buildApiUrl } from '../utils/api';
import { toast } from 'react-toastify';

const AdminDebug = () => {
  const { user, isAuthenticated, adminLogin } = useUser();
  const [debugInfo, setDebugInfo] = useState({});
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    // Check current state
    setDebugInfo({
      isAuthenticated,
      userRole: user?.role,
      userId: user?.id,
      userName: user?.fullName,
      hasToken: !!localStorage.getItem('kre8_token'),
      token: localStorage.getItem('kre8_token')?.substring(0, 20) + '...'
    });
  }, [user, isAuthenticated]);

  const testAdminLogin = async () => {
    setLoading(true);
    try {
      const result = await adminLogin('admin@kre8.com', 'admin123');
      if (result.success) {
        toast.success('Admin login successful!');
        setDebugInfo(prev => ({
          ...prev,
          isAuthenticated: true,
          userRole: result.user.role,
          userId: result.user.id,
          userName: result.user.fullName
        }));
      } else {
        toast.error(`Login failed: ${result.message}`);
      }
    } catch (error) {
      toast.error(`Login error: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  const testAdminAPI = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem('kre8_token');
      const response = await fetch(buildApiUrl('/admin/stats'), {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (response.ok) {
        const data = await response.json();
        toast.success('Admin API working!');
        console.log('Admin stats:', data);
      } else {
        const errorData = await response.json();
        toast.error(`API Error: ${errorData.message}`);
      }
    } catch (error) {
      toast.error(`API Error: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  const clearAuth = () => {
    localStorage.removeItem('kre8_token');
    window.location.reload();
  };

  return (
    <div style={{ 
      padding: '2rem', 
      backgroundColor: '#0a0a0a', 
      color: 'white', 
      minHeight: '100vh',
      fontFamily: 'monospace'
    }}>
      <h1>🔧 Admin Debug Panel</h1>
      
      <div style={{ 
        backgroundColor: '#1a1a1a', 
        padding: '1rem', 
        borderRadius: '8px', 
        marginBottom: '2rem' 
      }}>
        <h2>Current State:</h2>
        <pre>{JSON.stringify(debugInfo, null, 2)}</pre>
      </div>

      <div style={{ marginBottom: '2rem' }}>
        <h2>Actions:</h2>
        <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
          <button 
            onClick={testAdminLogin}
            disabled={loading}
            style={{ 
              padding: '0.5rem 1rem', 
              backgroundColor: '#00ff88', 
              color: 'black',
              border: 'none',
              borderRadius: '4px',
              cursor: 'pointer'
            }}
          >
            {loading ? 'Testing...' : 'Test Admin Login'}
          </button>
          
          <button 
            onClick={testAdminAPI}
            disabled={loading || !isAuthenticated}
            style={{ 
              padding: '0.5rem 1rem', 
              backgroundColor: '#4a90e2', 
              color: 'white',
              border: 'none',
              borderRadius: '4px',
              cursor: 'pointer'
            }}
          >
            {loading ? 'Testing...' : 'Test Admin API'}
          </button>
          
          <button 
            onClick={clearAuth}
            style={{ 
              padding: '0.5rem 1rem', 
              backgroundColor: '#ff4444', 
              color: 'white',
              border: 'none',
              borderRadius: '4px',
              cursor: 'pointer'
            }}
          >
            Clear Auth & Reload
          </button>
        </div>
      </div>

      <div style={{ 
        backgroundColor: '#1a1a1a', 
        padding: '1rem', 
        borderRadius: '8px' 
      }}>
        <h2>Instructions:</h2>
        <ol>
          <li>Click "Test Admin Login" to login as admin</li>
          <li>If successful, click "Test Admin API" to verify backend</li>
          <li>If both work, go to <a href="/admin" style={{ color: '#00ff88' }}>/admin</a></li>
          <li>If issues persist, check browser console for errors</li>
        </ol>
      </div>
    </div>
  );
};

export default AdminDebug;
