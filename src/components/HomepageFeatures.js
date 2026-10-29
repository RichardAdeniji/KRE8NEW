import React from 'react';
import { Link } from 'react-router-dom';
import './HomepageFeatures.css';

const HomepageFeatures = () => {
  const features = [
    {
      icon: (
        <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M9 18V5l12-2v13" />
          <circle cx="6" cy="18" r="3" />
          <circle cx="18" cy="16" r="3" />
        </svg>
      ),
      title: 'Music creators',
      description:
        'Give fans access to exclusive tracks, early releases, demos, and music they won’t find everywhere else.',
    },
    {
      icon: (
        <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <polygon points="23 7 16 12 23 17 23 7" />
          <rect x="1" y="5" width="15" height="14" rx="2" ry="2" />
        </svg>
      ),
      title: 'Video creators',
      description:
        'Offer exclusive videos, extended cuts, behind-the-scenes content, and more of the work your audience wants to see.',
    },
    {
      icon: (
        <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z" />
          <path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z" />
        </svg>
      ),
      title: 'Educators & knowledge creators',
      description:
        'Turn your expertise into paid lessons, tutorials, guides, and educational content.',
    },
    {
      icon: (
        <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <circle cx="13.5" cy="6.5" r="0.5" fill="currentColor" />
          <circle cx="17.5" cy="10.5" r="0.5" fill="currentColor" />
          <circle cx="8.5" cy="7.5" r="0.5" fill="currentColor" />
          <circle cx="6.5" cy="12.5" r="0.5" fill="currentColor" />
          <path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.926 0 1.648-.746 1.648-1.688 0-.437-.18-.835-.437-1.125-.29-.289-.438-.652-.438-1.125a1.64 1.64 0 0 1 1.668-1.668h1.996c3.051 0 5.555-2.503 5.555-5.554C21.965 6.012 17.461 2 12 2z" />
        </svg>
      ),
      title: 'Artists & digital creators',
      description:
        'Make your creative work available to people who value it, from exclusive releases to digital resources.',
    },
    {
      icon: (
        <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
          <circle cx="12" cy="7" r="4" />
        </svg>
      ),
      title: 'Independent creators',
      description:
        'Build another way to earn from what you make, on your own terms, without waiting for someone else to give you an opportunity.',
    },
    {
      icon: (
        <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <line x1="12" y1="1" x2="12" y2="23" />
          <path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" />
        </svg>
      ),
      title: 'Your content. Your price.',
      description:
        'You decide what is exclusive and what it costs. Put a value on the work that shouldn’t stay free forever.',
    },
  ];

  return (
    <section className="homepage-features">
      <div className="homepage-container">
        <div className="homepage-features-header">
          <h2 className="homepage-features-title">Whatever you create, there’s value in it</h2>
          <p className="homepage-features-subtitle">
            KRE8 is for creators who want to do more with their skills, their ideas, and the audiences
            they’re building. You bring the creativity. KRE8 gives you a way to sell it.
          </p>
          <p style={{ marginTop: '0.75rem' }}>
            <Link to="/auth?mode=signup" className="homepage-btn homepage-btn-secondary" style={{ display: 'inline-flex' }}>
              Explore KRE8
            </Link>
          </p>
        </div>

        <div className="homepage-features-grid">
          {features.map((feature, index) => (
            <div key={index} className="homepage-feature-card">
              <div className="homepage-feature-icon" style={{ color: 'var(--color-leaf)' }}>
                {feature.icon}
              </div>
              <h3 className="homepage-feature-title">{feature.title}</h3>
              <p className="homepage-feature-description">{feature.description}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default HomepageFeatures;
