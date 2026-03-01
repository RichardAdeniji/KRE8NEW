import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useUser } from '../context/UserContext';
import { toast } from 'react-toastify';
import './AdminAuth.css';

const AdminAuth = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const { adminLogin } = useUser();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      const result = await adminLogin(email, password);
      if (result.success) {
        toast.success('Admin login successful!');
        navigate('/admin');
      } else {
        toast.error(result.message || 'Login failed. Please check your credentials.');
      }
    } catch (error) {
      console.error('Admin login error:', error);
      toast.error('An error occurred. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="admin-auth-page">
      <div className="admin-auth-container">
        <div className="admin-auth-header">
          <div className="admin-logo">
            <span className="admin-logo-text">KRE8</span>
          </div>
          <h1 className="admin-auth-title">Admin Access</h1>
          <p className="admin-auth-subtitle">Please enter your credentials to access the admin dashboard.</p>
        </div>

        <form className="admin-auth-form" onSubmit={handleSubmit}>
          <div className="form-group">
            <label htmlFor="email">Admin Email</label>
            <input
              type="email"
              id="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@kre8.com"
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="password">Password</label>
            <input
              type="password"
              id="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              required
            />
          </div>

          <button 
            type="submit" 
            className="admin-auth-btn" 
            disabled={isLoading}
          >
            {isLoading ? <div className="loading-spinner"></div> : 'Login to Dashboard'}
          </button>
        </form>

        <div className="admin-auth-footer">
          <button 
            className="back-to-site" 
            onClick={() => navigate('/')}
          >
            ← Back to main site
          </button>
        </div>
      </div>
    </div>
  );
};

export default AdminAuth;
