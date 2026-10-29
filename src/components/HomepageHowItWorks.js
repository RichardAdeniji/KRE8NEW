import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import './HomepageHowItWorks.css';

const creatorSteps = [
  {
    number: '01',
    icon: (
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <path d="M12 20h9" />
        <path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z" />
      </svg>
    ),
    title: 'Create what you love',
    description:
      'Make the music, videos, educational content, or digital products your audience wants. Your creativity comes first.',
  },
  {
    number: '02',
    icon: (
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <circle cx="18" cy="5" r="3" />
        <circle cx="6" cy="12" r="3" />
        <circle cx="18" cy="19" r="3" />
        <line x1="8.59" y1="13.51" x2="15.42" y2="17.49" />
        <line x1="15.41" y1="6.51" x2="8.59" y2="10.49" />
      </svg>
    ),
    title: 'Share it on KRE8',
    description:
      'Publish your content and give your audience a place to discover what you create, including exclusive work they can’t access for free.',
  },
  {
    number: '03',
    icon: (
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
        <path d="M7 11V7a5 5 0 0 1 10 0v4" />
      </svg>
    ),
    title: 'Let your audience unlock more',
    description:
      'Set a price for your exclusive content. Your supporters pay for access to the work they want to experience.',
  },
  {
    number: '04',
    icon: (
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <line x1="12" y1="1" x2="12" y2="23" />
        <path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" />
      </svg>
    ),
    title: 'Earn from your creativity',
    description:
      'Turn the value you create into income, one release, one product, and one supporter at a time.',
  },
];

const HomepageHowItWorks = () => {
  const [isVisible, setIsVisible] = useState(false);
  const sectionRef = useRef(null);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) setIsVisible(true);
      },
      { threshold: 0.1 }
    );

    if (sectionRef.current) observer.observe(sectionRef.current);

    return () => {
      if (sectionRef.current) observer.unobserve(sectionRef.current);
    };
  }, []);

  return (
    <section className="how-it-works" aria-labelledby="how-it-works-heading" ref={sectionRef}>
      <div className="homepage-container">
        <div className="how-it-works-header">
          <h2 id="how-it-works-heading" className="how-it-works-title">
            Create value. Sell it. Earn from it.
          </h2>
          <p className="how-it-works-subtitle">
            Turn your next release, video, lesson, or digital creation into an opportunity to earn.
          </p>
        </div>

        <div className="how-it-works-grid">
          {creatorSteps.map((step, index) => (
            <article
              key={step.number}
              className={`how-it-works-card ${isVisible ? 'visible' : ''}`}
              style={{ animationDelay: `${index * 0.1}s` }}
            >
              <span className="how-it-works-number">{step.number}</span>
              <div className="how-it-works-icon-tile">{step.icon}</div>
              <h3 className="how-it-works-card-title">{step.title}</h3>
              <p className="how-it-works-card-desc">{step.description}</p>
            </article>
          ))}
        </div>

        <div className="how-it-works-cta">
          <Link to="/auth?mode=signup" className="cta-arrow-btn">
            Start Earning on KRE8
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              style={{ marginLeft: '0.5rem' }}
            >
              <path d="M5 12h14M12 5l7 7-7 7" />
            </svg>
          </Link>
        </div>
      </div>
    </section>
  );
};

export default HomepageHowItWorks;
