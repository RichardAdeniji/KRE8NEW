import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import './Hero.css';

const Hero = () => {
  const navigate = useNavigate();

  const popularCategories = [
    { label: 'Music', slug: 'music' },
    { label: 'Video', slug: 'video' },
    { label: 'Photography', slug: 'photography' },
    { label: 'Design', slug: 'design' },
    { label: 'Tutorials', slug: 'tutorials' },
    { label: 'Presets', slug: 'presets' },
  ];

  const drops = [
    {
      title: 'Late Night LUT Pack',
      creator: 'Amaka Visuals',
      location: 'Lagos, NG',
      rate: '₦3,500',
      type: 'Photos',
    },
    {
      title: 'Afrobeats Type Beat',
      creator: 'Kofi Beats',
      location: 'Abuja, NG',
      rate: '₦2,000',
      type: 'Audio',
    },
    {
      title: 'Edit Masterclass Cut',
      creator: 'Studio North',
      location: 'Remote (NG)',
      rate: '₦5,000',
      type: 'Video',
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
              <span className="hero-kicker-text">For creators ready to earn</span>
            </div>

            {/* Stacked headline */}
            <h1 id="hero-heading" className="hero-headline">
              <span className="hero-headline-line">Create.</span>
              <span className="hero-headline-line hero-headline--leaf">Share.</span>
              <span className="hero-headline-line">Get Paid.</span>
            </h1>

            {/* Description */}
            <p className="hero-description">
              KRE8 is where Nigerian creators publish Drops — music, video, photos, and other digital
              work — and sell them on the feed. Set your price, unlock for fans, and get paid to your bank.
            </p>

            {/* Action buttons */}
            <div className="hero-actions">
              <Link to="/auth?mode=signup" className="hero-btn hero-btn--leaf">
                Start Creating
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
            <div className="hero-stats" aria-label="Platform highlights">
              <div className="hero-stat">
                <span className="hero-stat-number">Drops</span>
                <span className="hero-stat-label">Sell on the feed</span>
              </div>
              <span className="hero-stat-dot" aria-hidden>·</span>
              <div className="hero-stat">
                <span className="hero-stat-number">Paystack</span>
                <span className="hero-stat-label">Checkout</span>
              </div>
              <span className="hero-stat-dot" aria-hidden>·</span>
              <div className="hero-stat">
                <span className="hero-stat-number">NGN</span>
                <span className="hero-stat-label">Bank payouts</span>
              </div>
            </div>

            {/* Popular category chips */}
            <div className="hero-chips">
              <span className="hero-chips-label" id="popular-cats-label">Popular:</span>
              <div className="hero-chips-list" role="list" aria-labelledby="popular-cats-label">
                {popularCategories.map((cat) => (
                  <Link
                    key={cat.slug}
                    to="/auth?mode=signup"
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

          {/* ========== RIGHT COLUMN - DROP BOARD CARD (same layout as before) ========== */}
          <aside className="hero-right" aria-label="Example Drops">
            <div className="gig-board-card">
              {/* Card header with live dot */}
              <div className="gig-board-header">
                <div className="gig-board-title-wrap">
                  <span className="live-dot" aria-hidden>
                    <span className="live-dot-pulse" />
                  </span>
                  <h2 className="gig-board-title">Live on the feed</h2>
                </div>
                <Link to="/auth?mode=signup" className="gig-board-seeall">
                  Start Creating
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                    <line x1="5" y1="12" x2="19" y2="12" />
                    <polyline points="12 5 19 12 12 19" />
                  </svg>
                </Link>
              </div>

              {/* Drop list — same item structure as former gig list */}
              <ul className="gig-board-list">
                {drops.map((drop, idx) => (
                  <li key={idx} className="gig-item">
                    <button
                      type="button"
                      className="gig-item-btn"
                      onClick={() => navigate('/auth?mode=signup')}
                    >
                      <div className="gig-item-main">
                        <h3 className="gig-item-title">{drop.title}</h3>
                        <p className="gig-item-meta">
                          <span className="gig-item-company">{drop.creator}</span>
                          <span className="gig-item-sep" aria-hidden>•</span>
                          <span className="gig-item-location">{drop.location}</span>
                        </p>
                      </div>
                      <div className="gig-item-side">
                        <span className="gig-item-rate">{drop.rate}</span>
                        <span className="gig-item-type">{drop.type}</span>
                      </div>
                    </button>
                  </li>
                ))}
              </ul>

              {/* Card footer */}
              <div className="gig-board-footer">
                <span className="gig-board-footnote">
                  Examples only. Publish your own Drop and set your price.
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
