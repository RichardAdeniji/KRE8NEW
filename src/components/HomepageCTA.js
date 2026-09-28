import React from 'react';
import { Link } from 'react-router-dom';
import { useUser } from '../context/UserContext';
import './HomepageCTA.css';

const HomepageCTA = () => {
  const { isAuthenticated } = useUser();

  if (isAuthenticated) return null;

  return (
    <section className="homepage-cta">
      <div className="homepage-container">
        <div className="homepage-cta-card">
          <h2 className="homepage-cta-title">Ready to start job hunting?</h2>
          <p className="homepage-cta-description">
            Join thousands of Nigerian creators who are already finding work and building their careers on KRE8.
          </p>
          <div className="homepage-cta-buttons">
            <Link to="/auth" className="homepage-cta-btn homepage-cta-btn-primary">
              Sign Up
            </Link>
            <Link to="/auth?mode=login" className="homepage-cta-btn homepage-cta-btn-secondary">
              Login
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
};

export default HomepageCTA;
