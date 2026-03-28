import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { toast } from 'react-toastify';
import { useUser } from '../context/UserContext';
import { useNotifications } from '../context/NotificationContext';
import { buildApiUrl } from '../utils/api';
import './Login.css';

const Login = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { login } = useUser();
  const { addNotification } = useNotifications();
  
  // Get the page user was trying to access before login
  // If coming from home page, keep them on home page after login
  const from = location.state?.from !== undefined ? location.state.from : '/profile';
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    rememberMe: false
  });

  const [errors, setErrors] = useState({});

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
  };

  const validateForm = () => {
    const newErrors = {};

    if (!formData.email.trim()) {
      newErrors.email = 'Email is required';
    } else if (!/\S+@\S+\.\S+/.test(formData.email)) {
      newErrors.email = 'Email is invalid';
    }

    if (!formData.password) {
      newErrors.password = 'Password is required';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (validateForm()) {
      // Show loading toast
      const loadingToast = toast.loading('Logging you in...');
      
      const result = await login(formData.email, formData.password);
      
      // Dismiss loading toast
      toast.dismiss(loadingToast);
      
      if (result.success) {
        console.log('Login successful:', result.user);
        
        // Add welcome notification
        addNotification({
          type: 'success',
          message: `Welcome back, ${result.user.fullName.split(' ')[0]}! Ready to explore new opportunities?`,
          action: '/gigs'
        });
        
        setTimeout(() => navigate(from), 1500);
      } else {
        setErrors({ email: result.message });
        toast.error(result.message);
      }
    }
  };

  return (
    <div className="login-page">
      <div className="login-container">
        <div className="login-left">
          <Link to="/" className="back-to-home">
            <svg width="20" height="20" viewBox="0 0 20 20" fill="currentColor">
              <path d="M10 1l-9 9h6v9h6v-9h6l-9-9z" transform="rotate(270 10 10)"/>
            </svg>
            Back to Home
          </Link>

          <div className="login-content">
            <div className="logo-section">
              <div className="logo-icon">
                <img src="/Logo.png" alt="KRE8" />
              </div>
              <h1 className="logo-text">KRE8</h1>
            </div>

            <h2 className="login-title">Welcome Back!</h2>
            <p className="login-subtitle">
              Login to continue your creative journey
            </p>
          </div>
        </div>

        <div className="login-right">
          <div className="login-form-container">
            <h3 className="form-title">Login to Your Account</h3>
            
            <form onSubmit={handleSubmit} className="login-form">
              <div className="form-group">
                <label htmlFor="email">Email Address</label>
                <input
                  type="email"
                  id="email"
                  name="email"
                  value={formData.email}
                  onChange={handleChange}
                  placeholder="Enter your email"
                  className={errors.email ? 'error' : ''}
                />
                {errors.email && <span className="error-message">{errors.email}</span>}
              </div>

              <div className="form-group">
                <label htmlFor="password">Password</label>
                <input
                  type="password"
                  id="password"
                  name="password"
                  value={formData.password}
                  onChange={handleChange}
                  placeholder="Enter your password"
                  className={errors.password ? 'error' : ''}
                />
                {errors.password && <span className="error-message">{errors.password}</span>}
              </div>

              <div className="form-options">
                <label className="checkbox-label">
                  <input
                    type="checkbox"
                    name="rememberMe"
                    checked={formData.rememberMe}
                    onChange={handleChange}
                  />
                  <span>Remember me</span>
                </label>
                <a href="#forgot" className="forgot-link">Forgot password?</a>
              </div>

              <button type="submit" className="submit-btn">
                Login
              </button>
            </form>

            <div className="form-footer">
              <p>Don't have an account? <Link to="/signup">Sign Up</Link></p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;
