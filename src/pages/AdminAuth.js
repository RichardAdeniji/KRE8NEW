import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import { buildApiUrl } from '../utils/api';
import './AdminAuth.css';

const AdminAuth = () => {
  const navigate = useNavigate();
  const [isLogin, setIsLogin] = useState(true);
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    fullName: '',
    email: '',
    password: '',
    confirmPassword: ''
  });

  const handleInputChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      if (isLogin) {
        // Login
        const response = await fetch(buildApiUrl('/auth/admin/login'), {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            email: formData.email,
            password: formData.password
          })
        });

        const data = await response.json();

        if (response.ok) {
          localStorage.setItem('kre8_token', data.token);
          toast.success('Welcome back, Admin!');
          navigate('/admin');
        } else {
          toast.error(data.message || 'Login failed');
        }
      } else {
        // Signup
        if (formData.password !== formData.confirmPassword) {
          toast.error('Passwords do not match');
          setLoading(false);
          return;
        }

        const response = await fetch(buildApiUrl('/auth/admin/signup'), {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            fullName: formData.fullName,
            email: formData.email,
            password: formData.password
          })
        });

        const data = await response.json();

        if (response.ok) {
          localStorage.setItem('kre8_token', data.token);
          toast.success('Admin account created successfully!');
          navigate('/admin');
        } else {
          toast.error(data.message || 'Signup failed');
        }
      }
    } catch (error) {
      console.error('Auth error:', error);
      toast.error('Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="admin-auth-page">
      <div className="admin-auth-container">
        {/* Header */}
        <div className="admin-auth-header">
          <div className="admin-logo">
            <svg width="40" height="40" viewBox="0 0 400 400" fill="none">
              <path d="M240 40 L60 240 L180 240 L140 360 L320 160 L200 160 L240 40 Z" 
                    fill="#00ff88" 
                    stroke="#00ff88" 
                    strokeWidth="8" 
                    strokeLinejoin="miter"/>
            </svg>
            <span className="admin-logo-text">KRE8</span>
          </div>
          <h1 className="admin-auth-title">
            Admin {isLogin ? 'Login' : 'Signup'}
          </h1>
          <p className="admin-auth-subtitle">
            {isLogin 
              ? 'Access the admin panel to manage the platform' 
              : 'Create an admin account to access platform management tools'
            }
          </p>
        </div>

        {/* Form */}
        <form className="admin-auth-form" onSubmit={handleSubmit}>
          {!isLogin && (
            <div className="form-group">
              <label htmlFor="fullName">Full Name</label>
              <input
                type="text"
                id="fullName"
                name="fullName"
                value={formData.fullName}
                onChange={handleInputChange}
                required={!isLogin}
                placeholder="Enter your full name"
              />
            </div>
          )}

          <div className="form-group">
            <label htmlFor="email">Email Address</label>
            <input
              type="email"
              id="email"
              name="email"
              value={formData.email}
              onChange={handleInputChange}
              required
              placeholder="Enter your email"
            />
          </div>

          <div className="form-group">
            <label htmlFor="password">Password</label>
            <input
              type="password"
              id="password"
              name="password"
              value={formData.password}
              onChange={handleInputChange}
              required
              placeholder="Enter your password"
            />
          </div>

          {!isLogin && (
            <div className="form-group">
              <label htmlFor="confirmPassword">Confirm Password</label>
              <input
                type="password"
                id="confirmPassword"
                name="confirmPassword"
                value={formData.confirmPassword}
                onChange={handleInputChange}
                required={!isLogin}
                placeholder="Confirm your password"
              />
            </div>
          )}

          <button 
            type="submit" 
            className="admin-auth-btn"
            disabled={loading}
          >
            {loading ? (
              <div className="loading-spinner"></div>
            ) : (
              isLogin ? 'Login to Admin Panel' : 'Create Admin Account'
            )}
          </button>
        </form>

        {/* Toggle */}
        <div className="admin-auth-toggle">
          <p>
            {isLogin ? "Don't have an admin account?" : "Already have an admin account?"}
            <button 
              type="button"
              className="toggle-btn"
              onClick={() => setIsLogin(!isLogin)}
            >
              {isLogin ? 'Create one' : 'Login'}
            </button>
          </p>
        </div>

        {/* Back to site */}
        <div className="admin-auth-footer">
          <Link to="/" className="back-to-site">
            ← Back to KRE8
          </Link>
        </div>
      </div>
    </div>
  );
};

export default AdminAuth;
