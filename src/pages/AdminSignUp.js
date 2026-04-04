import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import { useUser } from '../context/UserContext';
import { buildApiUrl } from '../utils/api';
import './SignUp.css';

const AdminSignUp = () => {
  const navigate = useNavigate();
  const { register } = useUser();
  
  const [adminExists, setAdminExists] = useState(false);
  const [loading, setLoading] = useState(true);
  const [isCheckingEmail, setIsCheckingEmail] = useState(false);
  const [isCheckingUsername, setIsCheckingUsername] = useState(false);
  const emailCheckTimeout = useRef(null);
  const usernameCheckTimeout = useRef(null);

  const [currentStep, setCurrentStep] = useState(0);
  const [formData, setFormData] = useState({
    fullName: '',
    username: '',
    email: '',
    phoneNumber: '',
    password: '',
    confirmPassword: '',
    userType: 'admin',
    agreeToTerms: false
  });

  const [errors, setErrors] = useState({});
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  // Check if admin already exists
  useEffect(() => {
    const checkAdminExists = async () => {
      try {
        const response = await fetch(`${process.env.REACT_APP_API_URL || 'http://localhost:5000'}/api/auth/check-admin`);
        const data = await response.json();
        
        if (data.exists) {
          setAdminExists(true);
          toast.error('Admin account already exists');
          setTimeout(() => navigate('/admin/login'), 2000);
        }
      } catch (error) {
        console.error('Error checking admin existence:', error);
      } finally {
        setLoading(false);
      }
    };

    checkAdminExists();
  }, [navigate]);

  // Real-time email validation
  useEffect(() => {
    if (emailCheckTimeout.current) {
      clearTimeout(emailCheckTimeout.current);
    }

    if (formData.email && /\S+@\S+\.\S+/.test(formData.email)) {
      emailCheckTimeout.current = setTimeout(async () => {
        setIsCheckingEmail(true);
        try {
          const response = await fetch(buildApiUrl(`/auth/check-email?email=${encodeURIComponent(formData.email)}`));
          const data = await response.json();
          
          if (data.exists) {
            setErrors(prev => ({ ...prev, email: 'An account with this email already exists' }));
          } else {
            setErrors(prev => ({ ...prev, email: '' }));
          }
        } catch (error) {
          console.error('Error checking email:', error);
        } finally {
          setIsCheckingEmail(false);
        }
      }, 500); // Wait 500ms after user stops typing
    }

    return () => {
      if (emailCheckTimeout.current) {
        clearTimeout(emailCheckTimeout.current);
      }
    };
  }, [formData.email]);

  // Real-time username validation
  useEffect(() => {
    if (usernameCheckTimeout.current) {
      clearTimeout(usernameCheckTimeout.current);
    }

    if (formData.username && formData.username.length >= 3) {
      usernameCheckTimeout.current = setTimeout(async () => {
        setIsCheckingUsername(true);
        try {
          const response = await fetch(buildApiUrl(`/auth/check-username?username=${encodeURIComponent(formData.username)}`));
          const data = await response.json();
          
          if (data.exists) {
            setErrors(prev => ({ ...prev, username: 'This username is already taken' }));
          } else {
            setErrors(prev => ({ ...prev, username: '' }));
          }
        } catch (error) {
          console.error('Error checking username:', error);
        } finally {
          setIsCheckingUsername(false);
        }
      }, 500); // Wait 500ms after user stops typing
    }

    return () => {
      if (usernameCheckTimeout.current) {
        clearTimeout(usernameCheckTimeout.current);
      }
    };
  }, [formData.username]);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
    
    // Clear error when user starts typing
    if (errors[name]) {
      setErrors(prev => ({ ...prev, [name]: '' }));
    }
  };

  const validateStep = () => {
    const newErrors = {};

    if (currentStep === 0) {
      // Don't allow proceeding if checks are ongoing
      if (isCheckingEmail || isCheckingUsername) {
        toast.info('Please wait for availability checks to complete');
        return false;
      }

      if (!formData.fullName) {
        newErrors.fullName = 'Admin name is required';
      }
      if (!formData.username) {
        newErrors.username = 'Username is required';
      } else if (formData.username.length < 3) {
        newErrors.username = 'Username must be at least 3 characters';
      }
      if (!formData.email) {
        newErrors.email = 'Email is required';
      } else if (!/\S+@\S+\.\S+/.test(formData.email)) {
        newErrors.email = 'Email is invalid';
      }
      if (!formData.phoneNumber) {
        newErrors.phoneNumber = 'Phone number is required';
      }

      // Don't allow proceeding if there are availability errors
      if (errors.username || errors.email) {
        return false;
      }
    } else if (currentStep === 1) {
      if (!formData.password) {
        newErrors.password = 'Password is required';
      } else if (formData.password.length < 8) {
        newErrors.password = 'Password must be at least 8 characters';
      }
      if (!formData.confirmPassword) {
        newErrors.confirmPassword = 'Please confirm your password';
      } else if (formData.password !== formData.confirmPassword) {
        newErrors.confirmPassword = 'Passwords do not match';
      }
      if (!formData.agreeToTerms) {
        newErrors.agreeToTerms = 'You must agree to the terms and conditions';
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleNext = () => {
    if (validateStep()) {
      setCurrentStep(1);
      setErrors({});
    }
  };

  const handleBack = () => {
    if (currentStep > 0) {
      setCurrentStep(currentStep - 1);
      setErrors({});
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (validateStep()) {
      const loadingToast = toast.loading('Creating super admin account...');
      
      const { confirmPassword, ...userDataToSave } = formData;
      
      const result = await register(userDataToSave);
      
      toast.dismiss(loadingToast);
      
      if (result.success) {
        toast.success('Super admin account created successfully!');
        setTimeout(() => navigate('/admin/dashboard'), 1500);
      } else {
        toast.error(result.message || 'Super admin registration failed');
      }
    }
  };

  if (loading) {
    return (
      <div className="signup-page">
        <div className="signup-card">
          <div className="loading-spinner">Checking admin status...</div>
        </div>
      </div>
    );
  }

  if (adminExists) {
    return (
      <div className="signup-page">
        <div className="signup-card">
          <div className="signup-header">
            <h1 className="signup-heading">Admin Already Exists</h1>
            <p className="signup-subheading">
              An admin account has already been created for this platform.
            </p>
          </div>
          <div className="form-actions">
            <Link to="/admin/login" className="submit-btn">
              Go to Admin Login
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="signup-page">
      <div className="signup-card">
        <div className="signup-header">
          <h1 className="signup-heading">Create Super Admin Account</h1>
          <p className="signup-subheading">
            Set up the first administrator for KRE8 platform. This account will have full system privileges.
          </p>
        </div>

        <div className="step-indicator">
          <div className={`step ${currentStep >= 0 ? 'active' : ''}`}>
            <span>Admin Info</span>
          </div>
          <div className="step-line"></div>
          <div className={`step ${currentStep >= 1 ? 'active' : ''}`}>
            <span>Security</span>
          </div>
        </div>

        <h3 className="form-title">
          {currentStep === 0 ? 'Super Administrator Information' : 'Set Super Admin Password'}
        </h3>
        
        <form onSubmit={currentStep === 0 ? handleNext : handleSubmit} className="signup-form">
          {currentStep === 0 && (
            <>
              <div className="form-group">
                <label htmlFor="fullName">Admin Name</label>
                <input
                  type="text"
                  id="fullName"
                  name="fullName"
                  value={formData.fullName}
                  onChange={handleChange}
                  placeholder="Enter administrator name"
                  className={errors.fullName ? 'error' : ''}
                />
                {errors.fullName && <span className="error-message">{errors.fullName}</span>}
              </div>

              <div className="form-group">
                <label htmlFor="username">Admin Username</label>
                <input
                  type="text"
                  id="username"
                  name="username"
                  value={formData.username}
                  onChange={handleChange}
                  placeholder="Choose admin username"
                  className={errors.username ? 'error' : ''}
                  disabled={isCheckingUsername}
                />
                {isCheckingUsername && (
                  <span className="checking-message">Checking availability...</span>
                )}
                {errors.username && <span className="error-message">{errors.username}</span>}
              </div>

              <div className="form-group">
                <label htmlFor="email">Admin Email</label>
                <input
                  type="email"
                  id="email"
                  name="email"
                  value={formData.email}
                  onChange={handleChange}
                  placeholder="admin@kre8.com"
                  className={errors.email ? 'error' : ''}
                  disabled={isCheckingEmail}
                />
                {isCheckingEmail && (
                  <span className="checking-message">Checking availability...</span>
                )}
                {errors.email && <span className="error-message">{errors.email}</span>}
              </div>

              <div className="form-group">
                <label htmlFor="phoneNumber">Phone Number</label>
                <input
                  type="tel"
                  id="phoneNumber"
                  name="phoneNumber"
                  value={formData.phoneNumber}
                  onChange={handleChange}
                  placeholder="+1 (555) 123-4567"
                  className={errors.phoneNumber ? 'error' : ''}
                />
                {errors.phoneNumber && <span className="error-message">{errors.phoneNumber}</span>}
              </div>
            </>
          )}

          {currentStep === 1 && (
            <>
              <div className="form-group">
                <label htmlFor="password">Admin Password</label>
                <input
                  type={showPassword ? 'text' : 'password'}
                  id="password"
                  name="password"
                  value={formData.password}
                  onChange={handleChange}
                  placeholder="Create strong admin password"
                  className={errors.password ? 'error' : ''}
                />
                {errors.password && <span className="error-message">{errors.password}</span>}
              </div>

              <div className="form-group">
                <label htmlFor="confirmPassword">Confirm Password</label>
                <input
                  type={showConfirmPassword ? 'text' : 'password'}
                  id="confirmPassword"
                  name="confirmPassword"
                  value={formData.confirmPassword}
                  onChange={handleChange}
                  placeholder="Confirm admin password"
                  className={errors.confirmPassword ? 'error' : ''}
                />
                {errors.confirmPassword && <span className="error-message">{errors.confirmPassword}</span>}
              </div>

              <div className="form-group">
                <label className="checkbox-label">
                  <input
                    type="checkbox"
                    name="agreeToTerms"
                    checked={formData.agreeToTerms}
                    onChange={handleChange}
                  />
                  <span>
                    I agree to the <Link to="/terms" target="_blank">Terms of Service</Link> and <Link to="/privacy" target="_blank">Privacy Policy</Link> and acknowledge that I will have administrative privileges.
                  </span>
                </label>
                {errors.agreeToTerms && <span className="error-message">{errors.agreeToTerms}</span>}
              </div>
            </>
          )}

          <div className="form-actions">
            {currentStep > 0 && (
              <button type="button" className="back-btn" onClick={handleBack}>
                Back
              </button>
            )}
            <button type="submit" className="submit-btn">
              {currentStep === 0 ? 'Next' : 'Create Super Admin Account'}
            </button>
          </div>
        </form>

        <div className="back-row">
          <Link to="/admin/login" className="back-link">
            &larr; Back to Admin Login
          </Link>
        </div>
      </div>
    </div>
  );
};

export default AdminSignUp;
