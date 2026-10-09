import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import './HomepageHowItWorks.css';

const freelancerSteps = [
  {
    number: '01',
    title: 'Create your profile',
    description: 'Sign up free and build a professional profile that shows who you are and what you do.'
  },
  {
    number: '02',
    title: 'Showcase your work',
    description: 'Add your portfolio, skills, and links so clients can see your talent at a glance.'
  },
  {
    number: '03',
    title: 'Find & apply to gigs',
    description: 'Browse jobs and freelance gigs that match your skills, then apply in a few taps.'
  },
  {
    number: '04',
    title: 'Get hired & cash out',
    description: 'Connect with companies, deliver great work, and grow your income on KRE8.'
  }
];

const companySteps = [
  {
    number: '01',
    title: 'Post a job or gig',
    description: 'Create a listing in minutes — full-time roles, freelance projects, or one-off gigs.'
  },
  {
    number: '02',
    title: 'Browse creatives',
    description: 'Explore skilled freelancers and professionals by skill, location, and portfolio.'
  },
  {
    number: '03',
    title: 'Review applications',
    description: 'See who applied, check their profiles, and shortlist the best fit for your project.'
  },
  {
    number: '04',
    title: 'Hire & collaborate',
    description: 'Connect with talent, kick off the work, and build lasting creative partnerships.'
  }
];

const HomepageHowItWorks = () => {
  const [audience, setAudience] = useState('freelancer');
  const steps = audience === 'freelancer' ? freelancerSteps : companySteps;

  return (
    <section className="how-it-works" aria-labelledby="how-it-works-heading">
      <div className="homepage-container">
        <div className="how-it-works-header">
          <div className="how-it-works-kicker">
            <div className="how-it-works-kicker-rule" aria-hidden="true"></div>
            <span className="how-it-works-kicker-text">Simple by design</span>
          </div>
          <h2 id="how-it-works-heading" className="how-it-works-title">
            How it works
          </h2>
          <p className="how-it-works-subtitle">
            Whether you're looking for work or hiring talent, KRE8 keeps the path clear.
          </p>

          <div className="how-it-works-tabs" role="tablist" aria-label="Choose audience">
            <button
              type="button"
              role="tab"
              id="tab-freelancer"
              aria-selected={audience === 'freelancer'}
              aria-controls="how-steps-panel"
              className={`how-it-works-tab ${audience === 'freelancer' ? 'active' : ''}`}
              onClick={() => setAudience('freelancer')}
            >
              For freelancers
            </button>
            <button
              type="button"
              role="tab"
              id="tab-company"
              aria-selected={audience === 'company'}
              aria-controls="how-steps-panel"
              className={`how-it-works-tab ${audience === 'company' ? 'active' : ''}`}
              onClick={() => setAudience('company')}
            >
              For companies
            </button>
          </div>
        </div>

        <div
          id="how-steps-panel"
          role="tabpanel"
          aria-labelledby={audience === 'freelancer' ? 'tab-freelancer' : 'tab-company'}
          className="how-it-works-grid"
        >
          {steps.map((step) => (
            <article key={`${audience}-${step.number}`} className="how-it-works-card">
              <span className="how-it-works-number" aria-hidden="true">{step.number}</span>
              <h3 className="how-it-works-card-title">{step.title}</h3>
              <p className="how-it-works-card-desc">{step.description}</p>
            </article>
          ))}
        </div>

        <div className="how-it-works-cta">
          {audience === 'freelancer' ? (
            <Link to="/auth?mode=signup" className="homepage-btn homepage-btn-primary">
              Start as a freelancer
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ marginLeft: '0.5rem' }}>
                <path d="M5 12h14M12 5l7 7-7 7" />
              </svg>
            </Link>
          ) : (
            <Link to="/auth?mode=signup" className="homepage-btn homepage-btn-primary">
              Hire on KRE8
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ marginLeft: '0.5rem' }}>
                <path d="M5 12h14M12 5l7 7-7 7" />
              </svg>
            </Link>
          )}
        </div>
      </div>
    </section>
  );
};

export default HomepageHowItWorks;
