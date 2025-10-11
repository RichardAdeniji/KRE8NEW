import React from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import Navbar from '../components/Navbar';
import './ErrorPage.css';

const ErrorPage = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const error = location.state?.error || 'Page not found';

  const handleGoHome = () => {
    navigate('/');
  };

  const handleGoBack = () => {
    navigate(-1);
  };

  return (
    <div>
      <Navbar />
      <section className="hero error-hero">
        <div className="hero-container">
          <div className="hero-content">
            <div className="badge error-badge">
              <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
                <path d="M8 1l2 5h5l-4 3 2 5-5-3-5 3 2-5-4-3h5l2-5z"/>
              </svg>
              Oops! Something went wrong
            </div>

            <h1 className="hero-title error-title">
              <span className="title-line">Error</span>
              <span className="title-line">Occurred</span>
            </h1>

            <p className="hero-description error-description">
              {typeof error === 'string' ? error : 'An unexpected error occurred while processing your request.'}
            </p>

            <div className="hero-actions error-actions">
              <button className="explore-btn" onClick={handleGoHome}>
                Go Home
                <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
                  <path d="M8 1l7 6v8H1V7l7-6z"/>
                </svg>
              </button>
              <button className="post-gig-btn-hero" onClick={handleGoBack}>
                Go Back
              </button>
            </div>

            <div className="hero-quote error-quote">
              "Every error is a chance to <span className="quote-highlight">KRE8</span> something better."
            </div>
          </div>

          <div className="hero-images error-images">
            <div className="image-card large error-card">
              <div className="image-placeholder error-placeholder">
                <div className="placeholder-content error-content">
                  <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z"/>
                  </svg>
                </div>
              </div>
              <div className="stats-badge error-stats">
                <div className="stats-number">404</div>
                <div className="stats-label">Error Code</div>
              </div>
            </div>

            <div className="image-card small error-card-small">
              <div className="error-animation">
                <div className="error-circle"></div>
                <div className="error-circle"></div>
                <div className="error-circle"></div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};

export default ErrorPage;
