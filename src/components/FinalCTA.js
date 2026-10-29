import React from 'react';
import { Link } from 'react-router-dom';
import './FinalCTA.css';

const FinalCTA = () => {
  return (
    <section className="cta-section">
      <div className="homepage-container">
        <div className="cta-panel">
          <div className="cta-panel-text">
            <h2 className="cta-title">Your next creation could be worth more</h2>
            <p className="cta-subtitle">
              You’ve already put in the work. Start building your presence on KRE8 and turn more of
              what you create into an opportunity to get paid.
            </p>
            <p className="cta-subtitle" style={{ marginTop: '0.5rem', fontWeight: 600 }}>
              KRE8 — Create. Share. Get Paid.
            </p>
          </div>
          <div className="cta-buttons">
            <Link to="/auth?mode=signup" className="cta-btn cta-btn-primary">
              Start Creating
            </Link>
            <Link to="/browse-creatives" className="cta-btn cta-btn-secondary">
              Explore Creators
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
};

export default FinalCTA;
