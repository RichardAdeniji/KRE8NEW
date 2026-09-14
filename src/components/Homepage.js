import React from 'react';
import { Link } from 'react-router-dom';
import './Homepage.css';

const Homepage = () => {
  const categories = [
    { name: 'Design', slug: 'design' },
    { name: 'Development', slug: 'development' },
    { name: 'Marketing', slug: 'marketing' },
    { name: 'Video Editing', slug: 'video-editing' },
    { name: 'Photography', slug: 'photography' }
  ];

  return (
    <div className="homepage">
      <section className="homepage-hero" aria-label="Hero section">
        <div className="homepage-container">
          <div className="homepage-hero-grid">
            {/* Left Column */}
            <div className="homepage-hero-left">
              <div className="homepage-kicker">
                <div className="homepage-kicker-rule" aria-hidden="true"></div>
                <span className="homepage-kicker-text">Looking for a Job?</span>
              </div>
              
              <h1 className="homepage-headline">
                Become<br />
                <span className="homepage-headline-highlight">Visible.</span>
              </h1>
              
              <p className="homepage-description">
                Nigeria's premier marketplace for creators and job seekers. 
                Find freelance gigs, full-time jobs, and showcase your portfolio to top companies.
              </p>
              
              <div className="homepage-cta-buttons">
                <Link to="/gigs" className="homepage-btn homepage-btn-primary">
                  Find Work 
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ marginLeft: '0.5rem' }}>
                    <path d="M5 12h14M12 5l7 7-7 7"/>
                  </svg>
                </Link>
                <Link to="/hire-talent" className="homepage-btn homepage-btn-secondary">
                  Hire Creatives
                </Link>
              </div>
              
              <div className="homepage-stats">
                <span className="homepage-stat">10k+ Users</span>
                <span className="homepage-stat-separator" aria-hidden="true">·</span>
                <span className="homepage-stat">5k+ Jobs</span>
                <span className="homepage-stat-separator" aria-hidden="true">·</span>
                <span className="homepage-stat">50+ Companies</span>
              </div>
            </div>
            
            {/* Right Column */}
            <div className="homepage-hero-right">
              <div className="homepage-video-card">
                <video
                  className="homepage-video"
                  autoPlay
                  muted
                  loop
                  playsInline
                  controls
                  poster="https://kre8.ng/hero-poster.jpg"
                  aria-label="Platform demo video showing how to use KRE8"
                >
                  <source src="https://kre8.ng/hero-demo.mp4" type="video/mp4" />
                  Your browser does not support the video tag.
                </video>
              </div>
              
              <nav className="homepage-categories" aria-label="Browse by category">
                {categories.map((category) => (
                  <Link 
                    key={category.slug} 
                    to={`/gigs?category=${category.slug}`}
                    className="homepage-category-chip"
                  >
                    {category.name}
                  </Link>
                ))}
              </nav>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};

export default Homepage;