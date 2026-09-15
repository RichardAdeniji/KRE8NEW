import React from 'react';
import './Features.css';

const Features = () => {
  const features = [
    {
      iconBg: 'bg-leaf',
      iconRing: '',
      icon: (
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"/>
          <line x1="3" y1="6" x2="21" y2="6"/>
          <path d="M16 10a4 4 0 0 1-8 0v4"/>
          <path d="M8 10a4 4 0 0 1 8 0v4"/>
        </svg>
      ),
      title: 'The marketplace',
      description: 'Browse and apply to curated jobs from top companies. Filter by category, budget, and skills.',
      badge: null,
    },
    {
      iconBg: 'bg-gold',
      icon: (
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="12" r="10"/>
          <line x1="2" y1="12" x2="22" y2="12"/>
          <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1 4-10"/>
          <path d="M12 22a15.3 15.3 0 0 0 4-10 15.3 15.3 0 0 0 4-10"/>
        </svg>
      ),
      title: 'World class jobs',
      description: 'Access premium opportunities from leading companies and high-quality projects worldwide.',
      badge: null,
    },
    {
      iconBg: 'bg-ink',
      icon: (
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/>
          <circle cx="12" cy="7" r="4"/>
          <path d="M12 14v7"/>
          <path d="M8 17h8"/>
          <circle cx="12" cy="17" r="1"/>
        </svg>
      ),
      title: 'Freelancer opportunities',
      description: 'Discover diverse projects and career growth opportunities tailored to your skills and expertise.',
      badge: 'Hot',
    },
    {
      iconBg: 'bg-leaf-bright',
      icon: (
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/>
        </svg>
      ),
      title: 'Portfolio showcase',
      description: 'Display your best work with a beautiful portfolio. Add images, links, and project details.',
      badge: null,
    },
    {
      iconBg: 'bg-leaf-dark',
      icon: (
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
          <polyline points="14 2 14 8 20 8"/>
          <line x1="16" y1="13" x2="8" y2="13"/>
          <line x1="16" y1="17" x2="8" y2="17"/>
          <polyline points="10 9 9 9 8 9"/>
        </svg>
      ),
      title: 'Quick applications',
      description: 'Apply to jobs in seconds with custom proposals and suggested rates. Track everything.',
      badge: null,
    },
    {
      iconBg: 'bg-gold-dark',
      icon: (
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="12" r="3"/>
          <path d="M12 1v6m0 6v6m6-12h-6m-6 0h6"/>
          <path d="M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0z"/>
        </svg>
      ),
      title: 'Collaborative projects',
      description: 'Work together seamlessly with intuitive tools designed for smooth project management and communication.',
      badge: 'New',
    },
  ];

  return (
    <section className="features-section" aria-labelledby="features-heading">
      <div className="features-container">
        <header className="features-header">
          <div className="features-kicker">
            <span className="features-kicker-rule" aria-hidden />
            <span className="features-kicker-text">Why KRE8</span>
          </div>
          <h2 id="features-heading" className="features-title">
            Everything you need to thrive
          </h2>
          <p className="features-subtitle">
            A complete toolkit for creators, freelancers, and companies to connect, collaborate, and grow together.
          </p>
        </header>

        <ul className="features-grid" role="list">
          {features.map((feature, index) => (
            <li
              key={index}
              className={`feature-card feature-card--${index + 1}`}
              role="listitem"
            >
              {feature.badge && (
                <span className={`feature-badge feature-badge--${feature.badge.toLowerCase()}`}>
                  {feature.badge}
                </span>
              )}
              <div className={`feature-icon feature-icon--${feature.iconBg.replace('bg-', '')}`}>
                {feature.icon}
              </div>
              <h3 className="feature-title">{feature.title}</h3>
              <p className="feature-description">{feature.description}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
};

export default Features;
