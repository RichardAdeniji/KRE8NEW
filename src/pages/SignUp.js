import React, { useState, useEffect, useRef } from 'react';
import { buildApiUrl } from '../utils/api';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import { useUser } from '../context/UserContext';
import './SignUp.css';

const SignUp = () => {
  const navigate = useNavigate();
  const { register } = useUser();
  
  const skillOptions = [
    'Graphic Design', 'Web Development', 'Mobile Development', 'UI/UX Design',
    'Content Writing', 'Copywriting', 'Video Editing', 'Photography',
    'Social Media Management', 'Digital Marketing', 'SEO', 'Animation',
    'Illustration', 'Brand Strategy', 'Product Management', 'Data Analysis',
    'Voice Over', 'Music Production', '3D Modeling', 'Game Development'
  ];

  const companyTypes = [
    'Technology Startup',
    'E-commerce Business',
    'Marketing Agency',
    'Consulting Firm',
    'Creative Agency',
    'Real Estate',
    'Healthcare',
    'Education',
    'Finance',
    'Retail',
    'Hospitality',
    'Manufacturing',
    'Other'
  ];

  const [currentStep, setCurrentStep] = useState(1);
  const [formData, setFormData] = useState({
    fullName: '',
    username: '',
    email: '',
    phoneNumber: '',
    password: '',
    confirmPassword: '',
    userType: 'entrepreneur',
    primarySkill: '',
    secondarySkill: '',
    agreeToTerms: false
  });

  const [errors, setErrors] = useState({});
  const [isCheckingEmail, setIsCheckingEmail] = useState(false);
  const [isCheckingUsername, setIsCheckingUsername] = useState(false);
  const emailCheckTimeout = useRef(null);
  const usernameCheckTimeout = useRef(null);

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
    // Clear error for this field when user starts typing (except for email/username which are checked in real-time)
    if (errors[name] && name !== 'email' && name !== 'username') {
      setErrors(prev => ({ ...prev, [name]: '' }));
    }
  };

  const validateStep1 = () => {
    const newErrors = {};

    if (!formData.fullName.trim()) {
      newErrors.fullName = 'Full name is required';
    }

    if (!formData.username.trim()) {
      newErrors.username = 'Username is required';
    } else if (formData.username.length < 3) {
      newErrors.username = 'Username must be at least 3 characters';
    } else if (!/^[a-zA-Z0-9_]+$/.test(formData.username)) {
      newErrors.username = 'Username can only contain letters, numbers, and underscores';
    }

    if (!formData.email.trim()) {
      newErrors.email = 'Email is required';
    } else if (!/\S+@\S+\.\S+/.test(formData.email)) {
      newErrors.email = 'Email is invalid';
    }

    if (!formData.phoneNumber.trim()) {
      newErrors.phoneNumber = 'Phone number is required';
    } else if (!/^\+?[\d\s\-()]+$/.test(formData.phoneNumber)) {
      newErrors.phoneNumber = 'Phone number is invalid';
    }

    if (!formData.password) {
      newErrors.password = 'Password is required';
    } else if (formData.password.length < 8) {
      newErrors.password = 'Password must be at least 8 characters';
    }

    if (formData.password !== formData.confirmPassword) {
      newErrors.confirmPassword = 'Passwords do not match';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const validateStep2 = () => {
    const newErrors = {};

    if (!formData.primarySkill) {
      newErrors.primarySkill = 'Primary skill is required';
    }

    if (!formData.secondarySkill) {
      newErrors.secondarySkill = 'Secondary skill is required';
    }

    if (formData.primarySkill && formData.secondarySkill && formData.primarySkill === formData.secondarySkill) {
      newErrors.secondarySkill = 'Secondary skill must be different from primary skill';
    }

    if (!formData.agreeToTerms) {
      newErrors.agreeToTerms = 'You must agree to the terms and conditions';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleNext = (e) => {
    e.preventDefault();
    if (validateStep1()) {
      setCurrentStep(2);
    }
  };

  const handleBack = () => {
    setCurrentStep(1);
    setErrors({});
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (validateStep2()) {
      // Show loading toast
      const loadingToast = toast.loading('Creating your account...');
      
      // Remove confirmPassword before saving (don't store it)
      const { confirmPassword, ...userDataToSave } = formData;
      
      // Register user via API
      const result = await register(userDataToSave);
      
      // Dismiss loading toast
      toast.dismiss(loadingToast);
      
      if (result.success) {
        console.log('Account created:', result.user);
        toast.success('🎉 Account created successfully! Welcome to KRE8!');
        setTimeout(() => navigate('/profile'), 1500);
      } else {
        toast.error(result.message || 'Registration failed. Please try again.');
      }
    }
  };

  return (
    <div className="signup-page">
      <div className="signup-container">
        <div className="signup-left">
          <Link to="/" className="back-to-home">
            <svg width="20" height="20" viewBox="0 0 20 20" fill="currentColor">
              <path d="M10 1l-9 9h6v9h6v-9h6l-9-9z" transform="rotate(270 10 10)"/>
            </svg>
            Back to Home
          </Link>

          <div className="signup-content">
            <div className="logo-section">
              <div className="logo-icon">
                <svg width="32" height="32" viewBox="0 0 400 400" fill="none">
                  <path d="M240 40 L60 240 L180 240 L140 360 L320 160 L200 160 L240 40 Z" 
                        fill="#00ff88" 
                        stroke="#00ff88" 
                        strokeWidth="8" 
                        strokeLinejoin="miter"/>
                  <ellipse cx="280" cy="110" rx="20" ry="15" fill="#ff6b35" transform="rotate(-30 280 110)"/>
                </svg>
              </div>
              <h1 className="logo-text">KRE8</h1>
            </div>

            <h2 className="signup-title">Join the Freelancer Revolution</h2>
            <p className="signup-subtitle">
              Create your account and start turning your creativity into cash flow
            </p>

            <div className="features-list">
              <div className="feature-item">
                <svg width="20" height="20" viewBox="0 0 20 20" fill="currentColor">
                  <circle cx="10" cy="10" r="8" fill="#00ff88"/>
                  <path d="M6 10l3 3 5-6" stroke="#0a0a0a" strokeWidth="2" fill="none"/>
                </svg>
                <span>Connect with global talent</span>
              </div>
              <div className="feature-item">
                <svg width="20" height="20" viewBox="0 0 20 20" fill="currentColor">
                  <circle cx="10" cy="10" r="8" fill="#00ff88"/>
                  <path d="M6 10l3 3 5-6" stroke="#0a0a0a" strokeWidth="2" fill="none"/>
                </svg>
                <span>Monetize your skills</span>
              </div>
              <div className="feature-item">
                <svg width="20" height="20" viewBox="0 0 20 20" fill="currentColor">
                  <circle cx="10" cy="10" r="8" fill="#00ff88"/>
                  <path d="M6 10l3 3 5-6" stroke="#0a0a0a" strokeWidth="2" fill="none"/>
                </svg>
                <span>Build your portfolio</span>
              </div>
            </div>
          </div>
        </div>

        <div className="signup-right">
          <div className="signup-form-container">
            <div className="step-indicator">
              <div className={`step ${currentStep >= 1 ? 'active' : ''}`}>
                <div className="step-number">1</div>
                <span>Account Info</span>
              </div>
              <div className="step-line"></div>
              <div className={`step ${currentStep >= 2 ? 'active' : ''}`}>
                <div className="step-number">2</div>
                <span>Profile Setup</span>
              </div>
            </div>

            <h3 className="form-title">
              {currentStep === 1 ? 'Create Your Account' : 'Complete Your Profile'}
            </h3>
            
            <form onSubmit={currentStep === 1 ? handleNext : handleSubmit} className="signup-form">
              {currentStep === 1 && (
                <>
              <div className="form-group">
                <label htmlFor="fullName">Full Name</label>
                <input
                  type="text"
                  id="fullName"
                  name="fullName"
                  value={formData.fullName}
                  onChange={handleChange}
                  placeholder="Enter your full name"
                  className={errors.fullName ? 'error' : ''}
                />
                {errors.fullName && <span className="error-message">{errors.fullName}</span>}
              </div>

              <div className="form-group">
                <label htmlFor="username">Username</label>
                <input
                  type="text"
                  id="username"
                  name="username"
                  value={formData.username}
                  onChange={handleChange}
                  placeholder="Choose a unique username"
                  className={errors.username ? 'error' : ''}
                />
                {isCheckingUsername && <span className="checking-message">Checking availability...</span>}
                {!isCheckingUsername && errors.username && <span className="error-message"> {errors.username}</span>}
              </div>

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
                {isCheckingEmail && <span className="checking-message">Checking availability...</span>}
                {!isCheckingEmail && errors.email && <span className="error-message"> {errors.email}</span>}
              </div>

              <div className="form-group">
                <label htmlFor="phoneNumber">Phone Number</label>
                <input
                  type="tel"
                  id="phoneNumber"
                  name="phoneNumber"
                  value={formData.phoneNumber}
                  onChange={handleChange}
                  placeholder="Enter your phone number"
                  className={errors.phoneNumber ? 'error' : ''}
                />
                {errors.phoneNumber && <span className="error-message">{errors.phoneNumber}</span>}
              </div>

              <div className="form-group">
                <label htmlFor="password">Password</label>
                <input
                  type="password"
                  id="password"
                  name="password"
                  value={formData.password}
                  onChange={handleChange}
                  placeholder="Create a password (min. 8 characters)"
                  className={errors.password ? 'error' : ''}
                />
                {errors.password && <span className="error-message">{errors.password}</span>}
              </div>

              <div className="form-group">
                <label htmlFor="confirmPassword">Confirm Password</label>
                <input
                  type="password"
                  id="confirmPassword"
                  name="confirmPassword"
                  value={formData.confirmPassword}
                  onChange={handleChange}
                  placeholder="Confirm your password"
                  className={errors.confirmPassword ? 'error' : ''}
                />
                {errors.confirmPassword && <span className="error-message">{errors.confirmPassword}</span>}
              </div>

                </>
              )}

              {currentStep === 2 && (
                <>
              <div className="form-group">
                <label>I want to join as:</label>
                <div className="radio-group">
                  <label className="radio-label">
                    <input
                      type="radio"
                      name="userType"
                      value="entrepreneur"
                      checked={formData.userType === 'entrepreneur'}
                      onChange={handleChange}
                    />
                    <div className="radio-label-content">
                      <span>Entrepreneur</span>
                      <small>- Hire talented professionals</small>
                    </div>
                  </label>
                  <label className="radio-label">
                    <input
                      type="radio"
                      name="userType"
                      value="professional"
                      checked={formData.userType === 'professional'}
                      onChange={handleChange}
                    />
                    <div className="radio-label-content">
                      <span>Professional</span>
                      <small>- Offer your services and skills</small>
                    </div>
                  </label>
                </div>
              </div>

              <div className="form-group">
                <label htmlFor="primarySkill">Primary Skill</label>
                <select
                  id="primarySkill"
                  name="primarySkill"
                  value={formData.primarySkill}
                  onChange={handleChange}
                  className={errors.primarySkill ? 'error' : ''}
                >
                  <option value="">Select your primary skill</option>
                  {skillOptions.map((skill) => (
                    <option key={skill} value={skill}>{skill}</option>
                  ))}
                </select>
                {errors.primarySkill && <span className="error-message">{errors.primarySkill}</span>}
              </div>

              <div className="form-group">
                <label htmlFor="secondarySkill">Secondary Skill</label>
                <select
                  id="secondarySkill"
                  name="secondarySkill"
                  value={formData.secondarySkill}
                  onChange={handleChange}
                  className={errors.secondarySkill ? 'error' : ''}
                >
                  <option value="">Select your secondary skill</option>
                  {skillOptions.map((skill) => (
                    <option key={skill} value={skill}>{skill}</option>
                  ))}
                </select>
                {errors.secondarySkill && <span className="error-message">{errors.secondarySkill}</span>}
              </div>

              <div className="form-group checkbox-group">
                <label className="checkbox-label">
                  <input
                    type="checkbox"
                    name="agreeToTerms"
                    checked={formData.agreeToTerms}
                    onChange={handleChange}
                  />
                  <span>
                    I agree to the <a href="#terms">Terms of Service</a> and <a href="#privacy">Privacy Policy</a>
                  </span>
                </label>
                {errors.agreeToTerms && <span className="error-message">{errors.agreeToTerms}</span>}
              </div>
                </>
              )}

              <div className="form-actions">
                {currentStep === 2 && (
                  <button type="button" onClick={handleBack} className="back-btn">
                    Back
                  </button>
                )}
                <button type="submit" className="submit-btn">
                  {currentStep === 1 ? 'Next' : 'Create Account'}
                </button>
              </div>
            </form>

            <div className="form-footer">
              <p>Already have an account? <Link to="/login">Login</Link></p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SignUp;
