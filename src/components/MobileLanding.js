import React from 'react';
import './MobileLanding.css';

const MobileLanding = () => {
  return (
    <div className="mobile-landing">
      <header className="mobile-landing-topbar">
        <div className="mobile-landing-brand">
          <div className="mobile-landing-logo">
            <img src="/Logo.png" alt="KRE8" width="24" height="24" />
          </div>
          <span className="mobile-landing-wordmark">KRE8</span>
        </div>

        <button className="mobile-landing-menu" type="button" aria-label="Open menu">
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            <line x1="4" y1="7" x2="20" y2="7" />
            <line x1="4" y1="12" x2="20" y2="12" />
            <line x1="4" y1="17" x2="20" y2="17" />
          </svg>
        </button>
      </header>

      <main className="mobile-landing-hero">
        <h1 className="mobile-landing-title">
          <span className="mobile-landing-title-line">Create.</span>
          <span className="mobile-landing-title-line">Collaborate.</span>
          <span className="mobile-landing-title-line mobile-landing-title-accent">Cash Out.</span>
        </h1>

        <p className="mobile-landing-description">
          The ultimate freelancer marketplace for global talent. Turn your creativity into cash flow with gigs, collaborations, and community.
        </p>
      </main>
    </div>
  );
};

export default MobileLanding;
