import React from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import { useUser } from '../context/UserContext';
import './Hero.css';
import './MobileLanding.css';

const MobileLanding = () => {
  const navigate = useNavigate();
  const { isAuthenticated } = useUser();

  const handleExploreClick = () => {
    navigate('/explore');
  };

  const handlePostGigClick = () => {
    if (isAuthenticated) {
      navigate('/create-gig');
    } else {
      toast.warning('Please log in to post a gig');
      setTimeout(() => navigate('/login', { state: { from: '/create-gig' } }), 1500);
    }
  };

  const handleViewPlansClick = () => {
    navigate('/subscription');
  };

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

        <div className="hero-actions mobile-landing-actions">
          <button className="explore-btn" onClick={handleExploreClick}>
            Explore Creators
            <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
              <path d="M8 1l1 1-5 5h11v2H4l5 5-1 1-7-7 7-7z" transform="rotate(180 8 8)" />
            </svg>
          </button>
          <button className="post-gig-btn-hero" onClick={handlePostGigClick}>Post a Gig</button>
          <button className="subscription-btn" onClick={handleViewPlansClick}>View Plans</button>
        </div>

        <div className="hero-quote mobile-landing-quote">
          "You don't wait for opportunities. You <span className="quote-highlight">KRE8</span> them."
        </div>

        <section className="mobile-landing-preview" aria-label="Platform Preview">
          <div className="mobile-landing-preview-card">
            <div className="mobile-landing-preview-icon" aria-hidden="true">
              <svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z" />
              </svg>
            </div>
            <div className="mobile-landing-preview-label">Platform Preview</div>
          </div>
        </section>
      </main>
    </div>
  );
};

export default MobileLanding;
