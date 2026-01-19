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

  const [currentStep, setCurrentStep] = useState(0); // Start at step 0 for user type selection
  const [formData, setFormData] = useState({
    fullName: '',
    username: '',
    email: '',
    phoneNumber: '',
    password: '',
    confirmPassword: '',
    userType: '', // Start empty - must be selected first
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

  const validateStep0 = () => {
    const newErrors = {};
    if (!formData.userType) {
      newErrors.userType = 'Please select whether you are a Company or Professional';
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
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
      newErrors.primarySkill = formData.userType === 'company' 
        ? 'Primary service area is required' 
        : 'Primary skill is required';
    }

    if (!formData.secondarySkill) {
      newErrors.secondarySkill = formData.userType === 'company'
        ? 'Secondary service area is required'
        : 'Secondary skill is required';
    }

    if (formData.primarySkill && formData.secondarySkill && formData.primarySkill === formData.secondarySkill) {
      newErrors.secondarySkill = formData.userType === 'company'
        ? 'Secondary service area must be different from primary'
        : 'Secondary skill must be different from primary skill';
    }

    if (!formData.agreeToTerms) {
      newErrors.agreeToTerms = 'You must agree to the terms and conditions';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleNext = (e) => {
    e.preventDefault();
    if (currentStep === 0 && validateStep0()) {
      setCurrentStep(1);
      setErrors({});
    } else if (currentStep === 1 && validateStep1()) {
      setCurrentStep(2);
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
                <img src="/Logo.png" alt="KRE8" />
              </div>
              <h1 className="logo-text">KRE8</h1>
            </div>

            <h2 className="signup-title">
              {formData.userType === 'company' 
                ? 'Find Top Creative Talent' 
                : formData.userType === 'professional'
                ? 'Join the Creator Revolution'
                : 'Join the KRE8 Community'}
            </h2>
            <p className="signup-subtitle">
              {formData.userType === 'company'
                ? 'Connect with skilled professionals and bring your projects to life'
                : formData.userType === 'professional'
                ? 'Create your account and start turning your creativity into cash flow'
                : 'Create your account and start your creative journey'}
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
              <div className={`step ${currentStep >= 0 ? 'active' : ''}`}>
                <span>Choose Type</span>
              </div>
              <div className="step-line"></div>
              <div className={`step ${currentStep >= 1 ? 'active' : ''}`}>
                <span>Account Info</span>
              </div>
              <div className="step-line"></div>
              <div className={`step ${currentStep >= 2 ? 'active' : ''}`}>
                <span>Profile Setup</span>
              </div>
            </div>

            <h3 className="form-title">
              {currentStep === 0 
                ? 'Welcome to KRE8' 
                : currentStep === 1 
                ? 'Create Your Account' 
                : formData.userType === 'company'
                ? 'Complete Your Company Profile'
                : 'Complete Your Professional Profile'}
            </h3>
            
            <form onSubmit={currentStep < 2 ? handleNext : handleSubmit} className="signup-form">
              {currentStep === 0 && (
                <>
              <div className="form-group">
                <label>I want to join as:</label>
                <div className="radio-group">
                  <label className={`radio-label ${formData.userType === 'company' ? 'selected' : ''}`}>
                    <input
                      type="radio"
                      name="userType"
                      value="company"
                      checked={formData.userType === 'company'}
                      onChange={handleChange}
                    />
                    <div className="radio-label-content">
                      <span>Company</span>
                      <small>Hire talented professionals for your projects</small>
                    </div>
                  </label>
                  <label className={`radio-label ${formData.userType === 'professional' ? 'selected' : ''}`}>
                    <input
                      type="radio"
                      name="userType"
                      value="professional"
                      checked={formData.userType === 'professional'}
                      onChange={handleChange}
                    />
                    <div className="radio-label-content">
                      <span>Professional</span>
                      <small>Offer your creative services and skills</small>
                    </div>
                  </label>
                </div>
                {errors.userType && <span className="error-message">{errors.userType}</span>}
              </div>
                </>
              )}

              {currentStep === 1 && (
                <>
              <div className="form-group">
                <label htmlFor="fullName">
                  {formData.userType === 'company' ? 'Company/Contact Name' : 'Full Name'}
                </label>
                <input
                  type="text"
                  id="fullName"
                  name="fullName"
                  value={formData.fullName}
                  onChange={handleChange}
                  placeholder={formData.userType === 'company' ? "Enter company or contact name" : "Enter your full name"}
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
                <label htmlFor="primarySkill">
                  {formData.userType === 'company' ? 'Primary Service Area' : 'Primary Skill'}
                </label>
                <input
                  type="text"
                  id="primarySkill"
                  name="primarySkill"
                  value={formData.primarySkill}
                  onChange={handleChange}
                  placeholder={
                    formData.userType === 'company'
                      ? "What services do you typically need? (e.g., Web Development, Graphic Design)"
                      : "Enter your primary skill (e.g., Graphic Design, Web Development)"
                  }
                  className={errors.primarySkill ? 'error' : ''}
                />
                {errors.primarySkill && <span className="error-message">{errors.primarySkill}</span>}
              </div>

              <div className="form-group">
                <label htmlFor="secondarySkill">
                  {formData.userType === 'company' ? 'Secondary Service Area' : 'Secondary Skill'}
                </label>
                <input
                  type="text"
                  id="secondarySkill"
                  name="secondarySkill"
                  value={formData.secondarySkill}
                  onChange={handleChange}
                  placeholder={
                    formData.userType === 'company'
                      ? "What other services do you need? (e.g., Content Writing, Video Editing)"
                      : "Enter your secondary skill (e.g., Content Writing, Video Editing)"
                  }
                  className={errors.secondarySkill ? 'error' : ''}
                />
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
                {currentStep > 0 && (
                  <button type="button" onClick={handleBack} className="back-btn">
                    Back
                  </button>
                )}
                <button type="submit" className="submit-btn">
                  {currentStep === 0 ? 'Continue' : currentStep === 1 ? 'Next' : 'Create Account'}
                </button>
              </div>
            </form>

            <div className="form-footer">
              <div className="divider">
                <span>or</span>
              </div>

              {/* Google Sign-Up Button */}
              <button
                type="button"
                className="google-signin-btn"
                onClick={() => {
                  window.location.href = buildApiUrl('/auth/google');
                }}
              >
                <svg width="20" height="20" viewBox="0 0 24 24">
                  <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                  <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                  <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
                  <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
                </svg>
                Sign up with Google
              </button>

              <p>Already have an account? <Link to="/login">Login</Link></p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SignUp;
