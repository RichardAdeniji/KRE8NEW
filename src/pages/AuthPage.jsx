import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import { useUser } from '../context/UserContext';
import { buildApiUrl } from '../utils/api';
import './AuthPage.css';

const AuthPage = () => {
  const navigate = useNavigate();
  const { login, register } = useUser();
  const [isLogin, setIsLogin] = useState(true);
  const [isLoading, setIsLoading] = useState(false);
  
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    fullName: '',
    username: ''
  });

  // Availability and validation states
  const [emailAvailable, setEmailAvailable] = useState(null);
  const [usernameAvailable, setUsernameAvailable] = useState(null);
  const [checkingEmail, setCheckingEmail] = useState(false);
  const [checkingUsername, setCheckingUsername] = useState(false);
  const [passwordError, setPasswordError] = useState('');

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));

    // Reset availability states when input changes
    if (name === 'email') {
      setEmailAvailable(null);
    }
    if (name === 'username') {
      setUsernameAvailable(null);
    }
    if (name === 'password') {
      validatePassword(value);
    }
  };

  // Password validation function
  const validatePassword = (password) => {
    if (!password) {
      setPasswordError('');
      return;
    }

    const errors = [];

    // Check length
    if (password.length < 8) {
      errors.push('at least 8 characters');
    }

    // Check for capital letter
    if (!/[A-Z]/.test(password)) {
      errors.push('a capital letter');
    }

    // Check for small letter
    if (!/[a-z]/.test(password)) {
      errors.push('a small letter');
    }

    // Check for number
    if (!/[0-9]/.test(password)) {
      errors.push('a number');
    }

    // Check for special character
    if (!/[^a-zA-Z0-9]/.test(password)) {
      errors.push('a special character');
    }

    if (errors.length > 0) {
      setPasswordError(`Password must contain ${errors.join(', ')}`);
    } else {
      setPasswordError('');
    }
  };

  // Email availability check
  const checkEmailAvailability = async (email) => {
    if (!email || !email.includes('@')) return;

    setCheckingEmail(true);
    try {
      const response = await fetch(buildApiUrl(`/auth/check-email?email=${encodeURIComponent(email)}`));
      const data = await response.json();
      setEmailAvailable(!data.exists);
    } catch (error) {
      console.error('Error checking email:', error);
    } finally {
      setCheckingEmail(false);
    }
  };

  // Username availability check
  const checkUsernameAvailability = async (username) => {
    if (!username || username.length < 3) return;

    setCheckingUsername(true);
    try {
      // Convert to lowercase for case-insensitive comparison
      const response = await fetch(buildApiUrl(`/auth/check-username?username=${encodeURIComponent(username.toLowerCase())}`));
      const data = await response.json();
      setUsernameAvailable(!data.exists);
    } catch (error) {
      console.error('Error checking username:', error);
    } finally {
      setCheckingUsername(false);
    }
  };

  // Debounced checks
  useEffect(() => {
    const emailTimer = setTimeout(() => {
      if (formData.email && !isLogin) {
        checkEmailAvailability(formData.email);
      }
    }, 500);

    return () => clearTimeout(emailTimer);
  }, [formData.email, isLogin]);

  useEffect(() => {
    const usernameTimer = setTimeout(() => {
      if (formData.username && !isLogin) {
        checkUsernameAvailability(formData.username);
      }
    }, 500);

    return () => clearTimeout(usernameTimer);
  }, [formData.username, isLogin]);

  const handleGoogleAuth = () => {
    // Redirect to Google OAuth - Note: auth routes are at /auth, not /api/auth
    const baseUrl = process.env.REACT_APP_API_URL || 'https://kre8-backend.onrender.com/api';
    const authBaseUrl = baseUrl.replace('/api', '');
    window.location.href = `${authBaseUrl}/auth/google`;
  };

  const handleEmailAuth = async (e) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      if (isLogin) {
        // Login flow
        const result = await login(formData, 'user');
        
        if (result.success) {
          toast.success('Welcome back!');
          
          // Check if profile is complete
          if (result.user.profileComplete) {
            navigate('/profile');
          } else {
            navigate('/complete-profile');
          }
        } else {
          toast.error(result.message || 'Login failed');
        }
      } else {
        // Registration flow - validate first
        // Check email availability
        if (emailAvailable === false) {
          toast.error('This email is already registered');
          setIsLoading(false);
          return;
        }

        // Check username availability
        if (usernameAvailable === false) {
          toast.error('This username is already taken');
          setIsLoading(false);
          return;
        }

        // Check password requirements
        if (passwordError) {
          toast.error(passwordError);
          setIsLoading(false);
          return;
        }

        const registrationData = {
          ...formData,
          username: formData.username.toLowerCase(), // Store username in lowercase for consistency
          userType: 'freelancer', // Default to freelancer for now
          agreeToTerms: true
        };

        const result = await register(registrationData);
        
        if (result.success) {
          toast.success('Account created successfully!');
          // Redirect to profile completion
          navigate('/complete-profile');
        } else {
          toast.error(result.message || 'Registration failed');
        }
      }
    } catch (error) {
      toast.error('An error occurred. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const toggleAuthMode = () => {
    setIsLogin(!isLogin);
    // Clear form data when switching modes
    setFormData({
      email: '',
      password: '',
      fullName: '',
      username: ''
    });
  };

  return (
    <div className="auth-page">
      <div className="auth-container">
        {/* Left Panel - Burgundy */}
        <div className="auth-left-panel">
          <div className="auth-left-content">
            {/* Headline */}
            <h1 className="auth-headline">Become Visible</h1>

            {/* Benefit Points */}
            <div className="auth-benefits">
              <div className="benefit-item">
                <svg className="check-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="20 6 9 17 4 12" />
                </svg>
                <span>Over 100 categories</span>
              </div>
              <div className="benefit-item">
                <svg className="check-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="20 6 9 17 4 12" />
                </svg>
                <span>Quality jobs found faster</span>
              </div>
              <div className="benefit-item">
                <svg className="check-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="20 6 9 17 4 12" />
                </svg>
                <span>Access to talent and businesses across the globe</span>
              </div>
            </div>
          </div>
        </div>

        {/* Right Panel - White */}
        <div className="auth-right-panel">
          <div className="auth-right-content">
            {/* Heading */}
            <h2 className="auth-heading">Sign in to your account</h2>

            {/* Subtext */}
            <p className="auth-subtext">
              {isLogin ? (
                <>
                  Don't have an account? 
                  <button className="auth-link" onClick={toggleAuthMode}>Join here</button>
                </>
              ) : (
                <>
                  Already have an account? 
                  <button className="auth-link" onClick={toggleAuthMode}>Sign in</button>
                </>
              )}
            </p>

            {/* Auth Buttons */}
            <div className="auth-buttons">
              <button 
                className="auth-btn google-btn"
                onClick={handleGoogleAuth}
                disabled={isLoading}
              >
                <svg className="btn-icon" width="16" height="16" viewBox="0 0 24 24">
                  <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
                  <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
                  <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
                  <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
                </svg>
                Continue with Google
              </button>

              <button 
                className="auth-btn email-btn"
                onClick={() => {
                  // Toggle the form view
                  const formSection = document.querySelector('.auth-form');
                  formSection.scrollIntoView({ behavior: 'smooth' });
                }}
                disabled={isLoading}
              >
                <svg className="btn-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/>
                  <polyline points="22,6 12,13 2,6"/>
                </svg>
                Continue with email/username
              </button>
            </div>

            {/* Divider */}
            <div className="auth-divider">
              <div className="divider-line"></div>
              <span className="divider-text">OR</span>
              <div className="divider-line"></div>
            </div>

            {/* Email Form */}
            <form onSubmit={handleEmailAuth} className="auth-form">
              {!isLogin && (
                <div className="form-group">
                  <input
                    type="text"
                    name="fullName"
                    value={formData.fullName}
                    onChange={handleChange}
                    placeholder="Full name / Company Name"
                    required={!isLogin}
                    className="auth-input"
                  />
                </div>
              )}
              {!isLogin && (
                <div className="form-group">
                  <input
                    type="text"
                    name="username"
                    value={formData.username}
                    onChange={handleChange}
                    placeholder="Username"
                    required={!isLogin}
                    className="auth-input"
                  />
                  {checkingUsername && <span className="availability-check checking">Checking...</span>}
                  {usernameAvailable === true && <span className="availability-check available">✓ Username available</span>}
                  {usernameAvailable === false && <span className="availability-check unavailable">✗ Username taken</span>}
                </div>
              )}
              <div className="form-group">
                <input
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleChange}
                  placeholder="Email address"
                  required
                  className="auth-input"
                />
                {!isLogin && checkingEmail && <span className="availability-check checking">Checking...</span>}
                {!isLogin && emailAvailable === true && <span className="availability-check available">✓ Email available</span>}
                {!isLogin && emailAvailable === false && <span className="availability-check unavailable">✗ Email already registered</span>}
              </div>
              <div className="form-group">
                <input
                  type="password"
                  name="password"
                  value={formData.password}
                  onChange={handleChange}
                  placeholder="Password"
                  required
                  className="auth-input"
                />
                {!isLogin && passwordError && (
                  <span className="password-error">{passwordError}</span>
                )}
              </div>
              <button type="submit" className="auth-submit-btn" disabled={isLoading}>
                {isLoading ? (isLogin ? 'Signing in...' : 'Creating account...') : (isLogin ? 'Sign in' : 'Create account')}
              </button>
            </form>

            {/* Terms Text */}
            <p className="auth-terms">
              By joining, you agree to the KRE8 <Link to="/terms" className="auth-link">Terms of Service</Link> and to occasionally receive emails from us. Please read our <Link to="/privacy" className="auth-link">Privacy Policy</Link> to learn how we use your personal data.
            </p>

            {/* Back to Homepage */}
            <div className="auth-back">
              <Link to="/" className="back-link">← Back to homepage</Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AuthPage;