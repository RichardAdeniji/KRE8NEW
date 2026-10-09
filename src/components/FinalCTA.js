import React from 'react';
import { Link } from 'react-router-dom';
import './FinalCTA.css';

const FinalCTA = () => {
  return (
    <section className="cta-section">
      <div className="homepage-container">
        <div className="cta-content">
          <div className="cta-decoration cta-ring cta-ring-1"></div>
          <div className="cta-decoration cta-ring cta-ring-2"></div>
          <div className="cta-decoration cta-ring cta-ring-3"></div>
          <h2 className="cta-title">Ready to start job hunting?</h2>
          <p className="cta-subtitle">Join thousands of creatives already building their careers on KRE8</p>
          <div className="cta-buttons">
            <Link to="/auth?mode=signup" className="cta-btn cta-btn-primary">
              Sign Up
            </Link>
            <Link to="/auth?mode=login" className="cta-btn cta-btn-secondary">
              Log In
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
};

export default FinalCTA;
