import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import './Hero.css';

const Hero = () => {
  const navigate = useNavigate();

  const popularCategories = [
    { label: 'Design', slug: 'design' },
    { label: 'Development', slug: 'development' },
    { label: 'Management', slug: 'management' },
    { label: 'Marketing', slug: 'marketing' },
    { label: 'Video Editing', slug: 'video' },
    { label: 'Photography', slug: 'photography' },
  ];

  const gigs = [
    {
      title: 'Video Editor / Cinematographer',
      company: 'Nollywood Studios',
      location: 'Lagos, NG',
      rate: '₦180,000',
      type: 'Contract',
    },
    {
      title: 'Product Designer',
      company: 'Fintech Co.',
      location: 'Abuja, NG',
      rate: '₦95,000',
      type: 'Full-time',
    },
    {
      title: 'Senior Full-Stack Developer',
      company: 'Tech4Dev',
      location: 'Remote (NG)',
      rate: '₦250,000',
      type: 'Remote',
    },
  ];

  return (
    <section className="hero-section" aria-labelledby="hero-heading">
      <div className="hero-container">
        <div className="hero-grid">
          {/* ========== LEFT COLUMN ========== */}
          <div className="hero-left">
            {/* Kicker with green rule */}
            <div className="hero-kicker">
              <span className="hero-kicker-rule" aria-hidden />
              <span className="hero-kicker-text">Looking for a Job?</span>
            </div>

            {/* Stacked headline */}
            <h1 id="hero-heading" className="hero-headline">
              <span className="hero-headline-line">Create.</span>
              <span className="hero-headline-line hero-headline--leaf">Collaborate.</span>
              <span className="hero-headline-line">Cash Out.</span>
            </h1>

            {/* Description */}
            <p className="hero-description">
              KRE8 is the premium marketplace where Nigerian creators and job seekers connect with companies. 
              Browse curated opportunities, build your portfolio, collaborate with teams, and grow your career.
            </p>

            {/* Action buttons */}
            <div className="hero-actions">
              <Link to="/gigs" className="hero-btn hero-btn--leaf">
                Find Work
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                  <line x1="5" y1="12" x2="19" y2="12" />
                  <polyline points="12 5 19 12 12 19" />
                </svg>
              </Link>
              <Link to="/browse-creatives" className="hero-btn hero-btn--ghost">
                Browse Creatives
              </Link>
            </div>

            {/* Inline stats */}
            <div className="hero-stats" aria-label="Platform statistics">
              <div className="hero-stat">
                <span className="hero-stat-number">10k+</span>
                <span className="hero-stat-label">Users</span>
              </div>
              <span className="hero-stat-dot" aria-hidden>·</span>
              <div className="hero-stat">
                <span className="hero-stat-number">5k+</span>
                <span className="hero-stat-label">Jobs</span>
              </div>
              <span className="hero-stat-dot" aria-hidden>·</span>
              <div className="hero-stat">
                <span className="hero-stat-number">50+</span>
                <span className="hero-stat-label">Companies</span>
              </div>
            </div>

            {/* Popular category chips */}
            <div className="hero-chips">
              <span className="hero-chips-label" id="popular-cats-label">Popular:</span>
              <div className="hero-chips-list" role="list" aria-labelledby="popular-cats-label">
                {popularCategories.map((cat) => (
                  <Link
                    key={cat.slug}
                    to={`/gigs?category=${cat.slug}`}
                    className="hero-chip"
                    role="listitem"
                  >
                    {cat.label}
                  </Link>
                ))}
              </div>
            </div>

            {/* Video card directly under chips */}
            <figure className="hero-video-card" aria-label="KRE8 platform demo video">
              <video
                className="hero-video"
                src="/hero-demo.mp4"
                muted
                autoPlay
                loop
                playsInline
                controls
                poster=""
                preload="metadata"
              >
                Your browser does not support HTML5 video.
              </video>
            </figure>
          </div>

          {/* ========== RIGHT COLUMN - DARK JOB BOARD CARD ========== */}
          <aside className="hero-right" aria-label="Open gigs this week">
            <div className="gig-board-card">
              {/* Card header with live dot */}
              <div className="gig-board-header">
                <div className="gig-board-title-wrap">
                  <span className="live-dot" aria-hidden>
                    <span className="live-dot-pulse" />
                  </span>
                  <h2 className="gig-board-title">Open this week</h2>
                </div>
                <Link to="/gigs" className="gig-board-seeall">
                  See all
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                    <line x1="5" y1="12" x2="19" y2="12" />
                    <polyline points="12 5 19 12 12 19" />
                  </svg>
                </Link>
              </div>

              {/* Gig list */}
              <ul className="gig-board-list">
                {gigs.map((gig, idx) => (
                  <li key={idx} className="gig-item">
                    <button
                      type="button"
                      className="gig-item-btn"
                      onClick={() => navigate('/gigs')}
                    >
                      <div className="gig-item-main">
                        <h3 className="gig-item-title">{gig.title}</h3>
                        <p className="gig-item-meta">
                          <span className="gig-item-company">{gig.company}</span>
                          <span className="gig-item-sep" aria-hidden>•</span>
                          <span className="gig-item-location">{gig.location}</span>
                        </p>
                      </div>
                      <div className="gig-item-side">
                        <span className="gig-item-rate">{gig.rate}</span>
                        <span className="gig-item-type">{gig.type}</span>
                      </div>
                    </button>
                  </li>
                ))}
              </ul>

              {/* Card footer */}
              <div className="gig-board-footer">
                <span className="gig-board-footnote">
                  Rates shown are monthly estimates. Terms vary by role.
                </span>
              </div>
            </div>
          </aside>
        </div>
      </div>
    </section>
  );
};

export default Hero;
