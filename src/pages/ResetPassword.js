import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { toast } from 'react-toastify';
import { buildApiUrl } from '../utils/api';
import './AuthPage.css';

const passwordRequirements = (password) => {
  const errors = [];
  if (!password || password.length < 8) errors.push('at least 8 characters');
  if (!/[A-Z]/.test(password || '')) errors.push('a capital letter');
  if (!/[a-z]/.test(password || '')) errors.push('a small letter');
  if (!/[0-9]/.test(password || '')) errors.push('a number');
  if (!/[^a-zA-Z0-9]/.test(password || '')) errors.push('a special character');
  return errors;
};

const ResetPassword = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token') || '';
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const passwordError = password ? passwordRequirements(password) : [];

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!token) {
      toast.error('This reset link is invalid or has expired.');
      return;
    }
    if (passwordError.length) {
      toast.error(`Password must contain ${passwordError.join(', ')}`);
      return;
    }
    if (password !== confirmPassword) {
      toast.error('Passwords do not match');
      return;
    }

    setIsLoading(true);
    try {
      const response = await fetch(buildApiUrl('/auth/reset-password'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, password })
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok || data.success === false) {
        toast.error(data.message || 'This reset link is invalid or has expired.');
        return;
      }
      toast.success(data.message || 'Password updated. You can sign in now.');
      navigate('/auth?mode=login');
    } catch (error) {
      toast.error('Could not reset password. Try again.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-container">
        <div className="auth-left-panel">
          <div className="auth-left-content">
            <Link to="/" className="auth-logo" aria-label="KRE8 home">
              <img src="/logo.png?v=20261029" alt="KRE8" />
            </Link>
            <h1 className="auth-headline">Choose a new password</h1>
          </div>
        </div>
        <div className="auth-right-panel">
          <div className="auth-right-content">
            <h2 className="auth-heading">Reset password</h2>
            {!token ? (
              <p className="auth-subtext">This reset link is invalid or has expired.</p>
            ) : (
              <form onSubmit={handleSubmit} className="auth-form">
                <div className="form-group">
                  <input
                    type="password"
                    name="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="New password"
                    required
                    className="auth-input"
                  />
                  {passwordError.length > 0 && (
                    <span className="password-error">Password must contain {passwordError.join(', ')}</span>
                  )}
                </div>
                <div className="form-group">
                  <input
                    type="password"
                    name="confirmPassword"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Confirm new password"
                    required
                    className="auth-input"
                  />
                </div>
                <button type="submit" className="auth-submit-btn" disabled={isLoading}>
                  {isLoading ? 'Updating...' : 'Update password'}
                </button>
              </form>
            )}
            <div className="auth-back">
              <Link to="/auth?mode=login" className="back-link">← Back to sign in</Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ResetPassword;
