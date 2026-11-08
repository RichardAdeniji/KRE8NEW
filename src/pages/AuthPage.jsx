import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { toast } from 'react-toastify';
import { useUser } from '../context/UserContext';
import { buildApiUrl } from '../utils/api';
import { wakeBackend, waitForBackend } from '../utils/wakeBackend';
import { rememberAuthNext, resolvePostAuthPath } from '../utils/authRedirect';
import './AuthPage.css';

const AGE_CONFIRM_MESSAGE = 'You must confirm that you are 18 years of age or older to create an account.';

const AuthPage = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { login, register } = useUser();
  const [isLogin, setIsLogin] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const hasInitialized = useRef(false);
  const hasShownOauthError = useRef(false);
  const nextPath = searchParams.get('next');

  const [formData, setFormData] = useState({
    email: '',
    password: '',
    fullName: '',
    username: ''
  });

  const [emailAvailable, setEmailAvailable] = useState(null);
  const [usernameAvailable, setUsernameAvailable] = useState(null);
  const [checkingEmail, setCheckingEmail] = useState(false);
  const [checkingUsername, setCheckingUsername] = useState(false);
  const [passwordError, setPasswordError] = useState('');
  const [ageConfirmed, setAgeConfirmed] = useState(false);
  const [ageError, setAgeError] = useState('');

  useEffect(() => {
    wakeBackend();
  }, []);

  useEffect(() => {
    if (!hasInitialized.current) {
      const mode = searchParams.get('mode');
      if (mode === 'login') {
        setIsLogin(true);
      } else if (mode === 'signup') {
        setIsLogin(false);
      }
      hasInitialized.current = true;
    }
    rememberAuthNext(nextPath);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  useEffect(() => {
    if (hasShownOauthError.current) return;
    const error = searchParams.get('error');
    if (!error) return;

    hasShownOauthError.current = true;
    let message = 'Authentication failed. Please try again.';
    if (error === 'google-auth-failed') {
      message = 'Google authentication failed. Please try again.';
    } else if (error === 'no-user') {
      message = 'Unable to create user account. Please contact support.';
    } else if (error === 'auth-failed') {
      message = 'Authentication failed. Please try again.';
    }
    toast.error(message);
  }, [searchParams]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));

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

  const validatePassword = (password) => {
    if (!password) {
      setPasswordError('');
      return;
    }

    const errors = [];

    if (password.length < 8) {
      errors.push('at least 8 characters');
    }

    if (!/[A-Z]/.test(password)) {
      errors.push('a capital letter');
    }

    if (!/[a-z]/.test(password)) {
      errors.push('a small letter');
    }

    if (!/[0-9]/.test(password)) {
      errors.push('a number');
    }

    if (!/[^a-zA-Z0-9]/.test(password)) {
      errors.push('a special character');
    }

    if (errors.length > 0) {
      setPasswordError(`Password must contain ${errors.join(', ')}`);
    } else {
      setPasswordError('');
    }
  };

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

  const checkUsernameAvailability = async (username) => {
    if (!username || username.length < 3) return;

    setCheckingUsername(true);
    try {
      const response = await fetch(buildApiUrl(`/auth/check-username?username=${encodeURIComponent(username.toLowerCase())}`));
      const data = await response.json();
      setUsernameAvailable(!data.exists);
    } catch (error) {
      console.error('Error checking username:', error);
    } finally {
      setCheckingUsername(false);
    }
  };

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

  const goAfterAuth = (user) => {
    const path = resolvePostAuthPath({
      next: nextPath,
      profileComplete: true,
      userType: user?.userType || 'freelancer',
    });
    navigate(path, { replace: true });
  };

  const handleGoogleAuth = async () => {
    if (!isLogin && !ageConfirmed) {
      setAgeError(AGE_CONFIRM_MESSAGE);
      toast.error(AGE_CONFIRM_MESSAGE);
      return;
    }

    setIsLoading(true);
    toast.info('Logging you in.... this can take a few seconds');
    rememberAuthNext(nextPath);
    const ready = await waitForBackend(60000);
    if (!ready) {
      toast.error('Server is still starting. Please try again in a moment.');
      setIsLoading(false);
      return;
    }
    // The 18+ and terms confirmations ride along to the callback so they can be recorded.
    window.location.href = buildApiUrl(isLogin ? '/auth/google' : '/auth/google?age=1&terms=1');
  };

  const handleEmailAuth = async (e) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      if (isLogin) {
        const result = await login(formData, 'user');

        if (result.success) {
          toast.success('Welcome back!');
          goAfterAuth(result.user);
        } else {
          toast.error(result.message || 'Login failed');
        }
      } else {
        if (!ageConfirmed) {
          setAgeError(AGE_CONFIRM_MESSAGE);
          toast.error(AGE_CONFIRM_MESSAGE);
          setIsLoading(false);
          return;
        }

        if (emailAvailable === false) {
          toast.error('This email is already registered');
          setIsLoading(false);
          return;
        }

        if (usernameAvailable === false) {
          toast.error('This username is already taken');
          setIsLoading(false);
          return;
        }

        if (passwordError) {
          toast.error(passwordError);
          setIsLoading(false);
          return;
        }

        const registrationData = {
          ...formData,
          username: formData.username.toLowerCase(),
          agreeToTerms: true,
          ageConfirmed: true
        };

        const result = await register(registrationData);

        if (result.success) {
          toast.success("Account created — you're a Creative on KRE8");
          rememberAuthNext(nextPath);
          goAfterAuth(result.user);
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
    setFormData({
      email: '',
      password: '',
      fullName: '',
      username: ''
    });
    setAgeConfirmed(false);
    setAgeError('');
  };

  return (
    <div className="auth-page">
      <div className="auth-container">
        <div className="auth-left-panel">
          <div className="auth-left-content">
            <Link to="/" className="auth-logo" aria-label="KRE8 home">
              <img src="/Logo.png?v=20261029" alt="KRE8" />
            </Link>
            <h1 className="auth-headline">Create. Share. Get Paid</h1>

            <div className="auth-benefits">
              <div className="benefit-item">
                <svg className="check-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="20 6 9 17 4 12" />
                </svg>
                <span>Turn Creativity Into Income</span>
              </div>
              <div className="benefit-item">
                <svg className="check-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="20 6 9 17 4 12" />
                </svg>
                <span>Reach Beyond Your Audience</span>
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

        <div className="auth-right-panel">
          <div className="auth-right-content">
            <h2 className="auth-heading">
              {isLogin ? 'Sign in to your account' : 'Create your account'}
            </h2>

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

            {!isLogin && (
              <>
                <label className="auth-age-check">
                  <input
                    type="checkbox"
                    checked={ageConfirmed}
                    onChange={(e) => {
                      setAgeConfirmed(e.target.checked);
                      if (e.target.checked) setAgeError('');
                    }}
                  />
                  <span>I confirm that I am 18 years of age or older.</span>
                </label>
                {ageError && <span className="auth-age-error">{ageError}</span>}
              </>
            )}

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
                {isLoading ? 'Starting process...' : 'Continue with Google'}
              </button>
            </div>

            <div className="auth-divider">
              <div className="divider-line"></div>
              <span className="divider-text">OR</span>
              <div className="divider-line"></div>
            </div>

            <form onSubmit={handleEmailAuth} className="auth-form">
              {!isLogin && (
                <div className="form-group">
                  <input
                    type="text"
                    name="fullName"
                    value={formData.fullName}
                    onChange={handleChange}
                    placeholder="Full name"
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
              {isLogin && (
                <div className="form-group" style={{ alignItems: 'flex-end' }}>
                  <Link to="/forgot-password" className="auth-link">Forgot password?</Link>
                </div>
              )}
              <button type="submit" className="auth-submit-btn" disabled={isLoading}>
                {isLoading ? (isLogin ? 'Signing in...' : 'Creating account...') : (isLogin ? 'Sign in' : 'Create account')}
              </button>
            </form>

            <p className="auth-terms">
              By joining, you agree to the KRE8 <Link to="/terms" className="auth-link">Terms of Service</Link> and to occasionally receive emails from us. Please read our <Link to="/privacy" className="auth-link">Privacy Policy</Link> to learn how we use your personal data.
            </p>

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
