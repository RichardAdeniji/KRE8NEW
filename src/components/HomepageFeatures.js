import React from 'react';
import './HomepageFeatures.css';

const HomepageFeatures = () => {
  const features = [
    {
      icon: <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M3 3h18v18H3zM3 9h18M9 21V9"/></svg>,
      title: 'The Marketplace',
      description: 'Connect with Nigerian companies and find opportunities that match your skills and interests.'
    },
    {
      icon: <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="2" y="7" width="20" height="14" rx="2" ry="2"/><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/></svg>,
      title: 'World Class Jobs',
      description: 'Access premium job listings from top employers across Nigeria and beyond.'
    },
    {
      icon: <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M4.5 16.5c-1.5 1.26-2 5-2 5s3.74-.5 5-2c.71-.84.7-2.13-.09-2.91a2.18 2.18 0 0 0-2.91-.09z"/><path d="m12 15-3-3a22 22 0 0 1 2-3.95A12.88 12.88 0 0 1 22 2c0 2.72-.78 7.5-6 11a22.35 22.35 0 0 1-4 2z"/><path d="M9 12H4s.55-3.03 2-4c1.62-1.08 5 0 5 0"/><path d="M12 15v5s3.03-.55 4-2c1.08-1.62 0-5 0-5"/></svg>,
      title: 'Freelancer Opportunities',
      description: 'Monetize your skills with freelance gigs and project-based work.'
    },
    {
      icon: <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/></svg>,
      title: 'Portfolio Showcase',
      description: 'Build and display your portfolio to attract potential clients and employers.'
    },
    {
      icon: <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>,
      title: 'Quick Applications',
      description: 'Apply to jobs and gigs in seconds with our streamlined application process.'
    },
    {
      icon: <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="m11 7 2.2-2.2a2.42 2.42 0 0 1 3.4 0l1.6 1.6a2.42 2.42 0 0 1 0 3.4L16 11"/><path d="m7 17-2.2 2.2a2.42 2.42 0 0 1-3.4 0l-1.6-1.6a2.42 2.42 0 0 1 0-3.4L3 13"/><path d="M11 7 3 13"/><path d="M16 11l4 4"/></svg>,
      title: 'Collaborative Projects',
      description: 'Team up with other creators and work on exciting projects together.'
    }
  ];

  return (
    <section className="homepage-features">
      <div className="homepage-container">
        <div className="homepage-features-header">
          <h2 className="homepage-features-title">Everything you need to thrive</h2>
          <p className="homepage-features-subtitle">
            From finding your next gig to building your professional network, KRE8 provides all the tools you need to succeed.
          </p>
        </div>
        
        <div className="homepage-features-grid">
          {features.map((feature, index) => (
            <div key={index} className="homepage-feature-card">
              <div className="homepage-feature-icon" style={{ color: 'var(--color-leaf)' }}>{feature.icon}</div>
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