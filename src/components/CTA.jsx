import React from 'react';
import { Link } from 'react-router-dom';
import './CTA.css';

const CTA = () => {
  return (
    <section className="cta-section" aria-labelledby="cta-heading">
      <div className="cta-container">
        <div className="cta-slab">
          <div className="cta-content">
            <div className="cta-kicker">
              <span className="cta-kicker-rule" aria-hidden />
              <span className="cta-kicker-text">Join the marketplace</span>
            </div>
            <h2 id="cta-heading" className="cta-title">
              Ready to start job hunting?
            </h2>
            <p className="cta-subtitle">
              Join thousands of Nigerian creators and workers already building their careers on KRE8.
            </p>
            <div className="cta-actions">
              <Link to="/auth" className="cta-btn cta-btn--primary">
                Sign Up
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                  <line x1="5" y1="12" x2="19" y2="12" />
                  <polyline points="12 5 19 12 12 19" />
                </svg>
              </Link>
              <Link to="/auth?mode=login" className="cta-btn cta-btn--ghost">
                Login
              </Link>
            </div>
          </div>

          <div className="cta-decoration" aria-hidden>
            <div className="cta-blob cta-blob--leaf" />
            <div className="cta-blob cta-blob--gold" />
          </div>
        </div>
      </div>
    </section>
  );
};

export default CTA;
