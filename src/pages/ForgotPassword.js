import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'react-toastify';
import { buildApiUrl } from '../utils/api';
import './AuthPage.css';

const GENERIC_MESSAGE = 'If an account exists for that email, we sent a reset link.';

const ForgotPassword = () => {
  const [email, setEmail] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [sent, setSent] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email.trim()) {
      toast.error('Email is required');
      return;
    }

    setIsLoading(true);
    try {
      const response = await fetch(buildApiUrl('/auth/forgot-password'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim() })
      });
      const data = await response.json().catch(() => ({}));
      setSent(true);
      toast.success(data.message || GENERIC_MESSAGE);
    } catch (error) {
      setSent(true);
      toast.success(GENERIC_MESSAGE);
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
              <img src="/Logo.png?v=20261029" alt="KRE8" />
            </Link>
            <h1 className="auth-headline">Reset your password</h1>
            <div className="auth-benefits">
              <div className="benefit-item">
                <span>We will email a one-time link if that account exists.</span>
              </div>
            </div>
          </div>
        </div>
        <div className="auth-right-panel">
          <div className="auth-right-content">
            <h2 className="auth-heading">Forgot password</h2>
            {sent ? (
              <>
                <p className="auth-subtext">{GENERIC_MESSAGE} Check your inbox and spam folder.</p>
                <Link to="/auth?mode=login" className="auth-link">Back to sign in</Link>
              </>
            ) : (
              <>
                <p className="auth-subtext">Enter the email on your KRE8 account.</p>
                <form onSubmit={handleSubmit} className="auth-form">
                  <div className="form-group">
                    <input
                      type="email"
                      name="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="Email address"
                      required
                      className="auth-input"
                    />
                  </div>
                  <button type="submit" className="auth-submit-btn" disabled={isLoading}>
                    {isLoading ? 'Sending...' : 'Send reset link'}
                  </button>
                </form>
              </>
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

export default ForgotPassword;
