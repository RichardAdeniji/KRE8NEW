import React from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import Navbar from '../components/Navbar';
import './ErrorPage.css';

const DEFAULTS = {
  404: {
    kicker: 'Page not found',
    title: 'This page',
    highlight: 'isn\u2019t here.',
    body: 'The link is broken, outdated, or never existed. Jobs and creatives are still on KRE8 — pick a path below.',
  },
  500: {
    kicker: 'Server error',
    title: 'Something',
    highlight: 'broke.',
    body: 'We hit a problem on our side. Try again in a moment, or go back to the homepage.',
  },
  403: {
    kicker: 'Access denied',
    title: 'You can\u2019t',
    highlight: 'open this.',
    body: 'This page is restricted. Sign in with the right account, or head back to public pages.',
  },
};

const ErrorPage = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const stateError = location.state?.error;
  const stateCode = location.state?.code;
  const queryCode = new URLSearchParams(location.search).get('code');
  const isCatchAll = location.pathname !== '/error';

  const code = Number(stateCode || queryCode || (isCatchAll ? 404 : 404)) || 404;
  const preset = DEFAULTS[code] || DEFAULTS[404];

  const customMessage =
    typeof stateError === 'string' && stateError.trim() && stateError !== 'Page not found'
      ? stateError
      : null;

  const handleGoBack = () => {
    if (window.history.length > 1) navigate(-1);
    else navigate('/');
  };

  return (
    <div className="error-page">
      <Helmet>
        <title>{code === 404 ? 'Page not found' : `Error ${code}`}</title>
        <meta name="robots" content="noindex" />
      </Helmet>
      <Navbar />

      <main className="error-main">
        <div className="error-container">
          <div className="error-grid">
            <div className="error-copy">
              <div className="error-kicker">
                <div className="error-kicker-rule" aria-hidden="true" />
                <span className="error-kicker-text">{preset.kicker}</span>
              </div>

              <h1 className="error-headline">
                {preset.title}
                <br />
                <span className="error-headline-highlight">{preset.highlight}</span>
              </h1>

              <p className="error-description">{customMessage || preset.body}</p>

              <div className="error-actions">
                <Link to="/" className="error-btn error-btn-primary">
                  Go home
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                    <path d="M5 12h14M12 5l7 7-7 7" />
                  </svg>
                </Link>
                <button type="button" className="error-btn error-btn-secondary" onClick={handleGoBack}>
                  Go back
                </button>
              </div>
            </div>

            <aside className="error-aside" aria-hidden="true">
              <div className="error-code-card">
                <span className="error-code">{code}</span>
                <span className="error-code-label">Status</span>
              </div>

              <nav className="error-chips" aria-label="Helpful links">
                <Link to="/gigs" className="error-chip">Browse Jobs</Link>
                <Link to="/browse-creatives" className="error-chip">Browse Creatives</Link>
                <Link to="/about" className="error-chip">About</Link>
                <Link to="/contact" className="error-chip">Contact</Link>
              </nav>
            </aside>
          </div>
        </div>
      </main>
    </div>
  );
};

export default ErrorPage;
