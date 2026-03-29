import React from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import { useUser } from '../context/UserContext';
import { SynchronizedVideo } from './VideoSync';
import './Hero.css';
import './MobileLanding.css';

const MobileLanding = () => {
  const navigate = useNavigate();
  const { isAuthenticated } = useUser();

  const handleFindJobClick = () => {
    navigate('/gigs');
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
      <main className="mobile-landing-hero">
        <h1 className="mobile-landing-title">
          <span className="mobile-landing-title-line">Create.</span>
          <span className="mobile-landing-title-line">Collaborate.</span>
          <span className="mobile-landing-title-line mobile-landing-title-accent">Capitalize.</span>
        </h1>

        <p className="mobile-landing-description">
          The global marketplace built for organizations and the workforce they need. Turn your skills and specialties into income through gigs, freelancing, collaborations, and an effective job hub community.
        </p>

        <div className="hero-actions mobile-landing-actions">
          <div className="mobile-landing-button-row">
            <button className="post-gig-btn-hero" onClick={handlePostGigClick}>Post a Gig</button>
            <button className="find-job-btn" onClick={handleFindJobClick}>Find a Job</button>
          </div>
          <button className="subscription-btn" onClick={handleViewPlansClick} disabled>View Plans</button>
        </div>

        <div className="hero-quote mobile-landing-quote">
          "You don't wait for opportunities. You <span className="quote-highlight">KRE8</span> them."
        </div>

        <section className="mobile-landing-preview" aria-label="Platform Preview">
          <div className="mobile-landing-video-container">
            <SynchronizedVideo className="mobile-landing-video" id="hero-video-mobile" />
          </div>
        </section>
      </main>
    </div>
  );
};

export default MobileLanding;
