import React from 'react';
import { useNavigate } from 'react-router-dom';
import './CTA.css';

const CTA = () => {
  const navigate = useNavigate();

  const handleSignup = () => {
    navigate('/auth?mode=signup');
  };

  const handleLogin = () => {
    navigate('/auth?mode=login');
  };

  return (
    <section className="cta">
      <div className="cta-container">
        <div className="cta-content">
          <h2 className="cta-title">Ready to start Job Hunting?</h2>
          <p className="cta-subtitle">
            Join thousands of workers already building their careers on KRE8.
          </p>
          <div className="cta-buttons">
            <button className="cta-button cta-button-primary" onClick={handleSignup}>
              Sign Up
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <line x1="5" y1="12" x2="19" y2="12"></line>
                <polyline points="12 5 19 12 12 19"></polyline>
              </svg>
            </button>
            <button className="cta-button cta-button-secondary" onClick={handleLogin}>
              Login
            </button>
          </div>
        </div>
      </div>
    </section>
  );
};

export default CTA;
