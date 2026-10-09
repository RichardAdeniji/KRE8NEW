import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import './HomepageHowItWorks.css';

const freelancerSteps = [
  {
    number: '01',
    icon: (
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/>
        <circle cx="8.5" cy="7" r="4"/>
        <line x1="20" y1="8" x2="20" y2="14"/>
        <line x1="23" y1="11" x2="17" y2="11"/>
      </svg>
    ),
    title: 'Create your profile',
    description: 'Sign up free and build a professional profile that shows who you are and what you do.'
  },
  {
    number: '02',
    icon: (
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/>
      </svg>
    ),
    title: 'Showcase your work',
    description: 'Add your portfolio, skills, and links so clients can see your talent at a glance.'
  },
  {
    number: '03',
    icon: (
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <circle cx="11" cy="11" r="8"/>
        <line x1="21" y1="21" x2="16.65" y2="16.65"/>
      </svg>
    ),
    title: 'Find & apply to gigs',
    description: 'Browse jobs and freelance gigs that match your skills, then apply in a few taps.'
  },
  {
    number: '04',
    icon: (
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <path d="M20 12V8H6a2 2 0 0 1-2-2c-1.1 0-2 .9-2 2v12"/>
        <path d="M4 6c0 1.1.9 2 2 2v12c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2v-6"/>
        <path d="M15 3v6"/>
        <path d="M18 6l-3-3-3 3"/>
      </svg>
    ),
    title: 'Get hired & cash out',
    description: 'Connect with companies, deliver great work, and grow your income on KRE8.'
  }
];

const HomepageHowItWorks = () => {
  const [isVisible, setIsVisible] = useState(false);
  const sectionRef = useRef(null);

  // Intersection Observer for scroll animations
  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsVisible(true);
        }
      },
      { threshold: 0.1 }
    );

    if (sectionRef.current) {
      observer.observe(sectionRef.current);
    }

    return () => {
      if (sectionRef.current) {
        observer.unobserve(sectionRef.current);
      }
    };
  }, []);

  return (
    <section className="how-it-works" aria-labelledby="how-it-works-heading" ref={sectionRef}>
      <div className="homepage-container">
        <div className="how-it-works-header">
          <h2 id="how-it-works-heading" className="how-it-works-title">
            How it works
          </h2>
          <p className="how-it-works-subtitle">
            Whether you're looking for work or hiring talent, KRE8 keeps the path clear.
          </p>
        </div>

        <div className="how-it-works-grid">
          {freelancerSteps.map((step, index) => (
            <article
              key={step.number}
              className={`how-it-works-card ${isVisible ? 'visible' : ''}`}
              style={{ animationDelay: `${index * 0.1}s` }}
            >
              <span className="how-it-works-number">{step.number}</span>
              <div className="how-it-works-icon-tile">
                {step.icon}
              </div>
              <h3 className="how-it-works-card-title">{step.title}</h3>
              <p className="how-it-works-card-desc">{step.description}</p>
            </article>
          ))}
        </div>

        <div className="how-it-works-cta">
          <Link to="/auth?mode=signup" className="cta-arrow-btn">
            Start as a freelancer
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ marginLeft: '0.5rem' }}>
              <path d="M5 12h14M12 5l7 7-7 7" />
            </svg>
          </Link>
        </div>
      </div>
    </section>
  );
};

export default HomepageHowItWorks;
