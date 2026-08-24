import React from 'react';
import { useNavigate } from 'react-router-dom';
import VideoCarousel from './VideoCarousel';
import './Hero.css';

const Hero = () => {
  const navigate = useNavigate();

  const handleFindWorkClick = () => {
    navigate('/gigs');
  };

  const handleHireFreelancersClick = () => {
    navigate('/hire-talent');
  };

  const handleCategoryClick = (category) => {
    navigate(`/gigs?category=${category.toLowerCase()}`);
  };

  return (
    <section className="hero">
      <div className="hero-content">
        <div className="hero-text">
          <div className="hero-badge">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z" />
            </svg>
            <span>Looking for a Job?</span>
          </div>

          <h1 className="hero-title">
            Create. <span className="highlight">Collaborate.</span> Cash Out.
          </h1>

          <p className="hero-description">
            KRE8 is the premium marketplace where anyone looking for work connects with companies. 
            Discover opportunities, build your portfolio, and grow your career.
          </p>

          <div className="hero-actions">
            <button className="btn-primary" onClick={handleFindWorkClick}>
              Find Work
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <line x1="5" y1="12" x2="19" y2="12"></line>
                <polyline points="12 5 19 12 12 19"></polyline>
              </svg>
            </button>
            <button className="btn-secondary" onClick={handleHireFreelancersClick}>
              Hire Creatives
            </button>
          </div>
        </div>

        <div className="hero-sidebar">
          <div className="hero-stats">
            <div className="stat-item">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon>
              </svg>
              <span className="stat-text">10k+ Users</span>
            </div>
            <div className="stat-item">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <rect x="2" y="3" width="20" height="14" rx="2" ry="2"></rect>
                <line x1="8" y1="21" x2="16" y2="21"></line>
                <line x1="12" y1="17" x2="12" y2="21"></line>
              </svg>
              <span className="stat-text">5k+ Jobs</span>
            </div>
            <div className="stat-item">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="10"></circle>
                <polygon points="16.24 7.76 14.12 14.12 7.76 16.24 4.64 12 7.76 7.76 14.12 4.64 16.24 7.76"></polygon>
              </svg>
              <span className="stat-text">50+ Companies</span>
            </div>
          </div>

          <VideoCarousel />

          <div className="popular-categories">
            <span className="popular-label">Popular</span>
            <div className="popular-tags">
              <button className="popular-tag" onClick={() => handleCategoryClick('Design')}>Design</button>
              <button className="popular-tag" onClick={() => handleCategoryClick('Development')}>Development</button>
              <button className="popular-tag" onClick={() => handleCategoryClick('Writing')}>Management</button>
              <button className="popular-tag" onClick={() => handleCategoryClick('Marketing')}>Marketing</button>
              <button className="popular-tag" onClick={() => handleCategoryClick('Video')}>Video Editing</button>
              <button className="popular-tag" onClick={() => handleCategoryClick('Photography')}>Photography</button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default Hero;
