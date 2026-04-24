import React from 'react';
import { useNavigate } from 'react-router-dom';
import './ComingSoon.css';

const ComingSoon = ({ title, description, primaryAction, secondaryAction }) => {
  const navigate = useNavigate();

  const resolvedTitle = title || 'Coming Soon';
  const resolvedDescription =
    description || "We’re working hard to bring this feature to KRE8. It’s not available yet, but it’s on the way. Stay tuned for updates.";

  const resolvedSecondaryAction =
    secondaryAction || { label: 'Back to Home', to: '/' };

  const resolvedPrimaryAction =
    primaryAction || { label: 'Browse Marketplace', to: '/gigs' };

  return (
    <div className="coming-soon-page">
      <main className="coming-soon-main">
        <div className="coming-soon-card">
          <div className="coming-soon-icon-wrap" aria-hidden="true">
            <svg
              width="22"
              height="22"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <rect x="3" y="11" width="18" height="11" rx="2" />
              <path d="M7 11V7a5 5 0 0 1 10 0v4" />
            </svg>
          </div>

          <div className="coming-soon-label">COMING SOON</div>
          <h1 className="coming-soon-title">{resolvedTitle}</h1>
          <p className="coming-soon-description">{resolvedDescription}</p>

          <div className="coming-soon-actions">
            <button
              type="button"
              className="coming-soon-btn coming-soon-btn-secondary"
              onClick={() => navigate(resolvedSecondaryAction.to)}
            >
              {resolvedSecondaryAction.label}
            </button>
            <button
              type="button"
              className="coming-soon-btn coming-soon-btn-primary"
              onClick={() => navigate(resolvedPrimaryAction.to)}
            >
              {resolvedPrimaryAction.label}
            </button>
          </div>

          <div className="coming-soon-dots" aria-hidden="true">
            <span className="coming-soon-dot coming-soon-dot-active" />
            <span className="coming-soon-dot" />
            <span className="coming-soon-dot" />
            <span className="coming-soon-dot" />
          </div>
        </div>
      </main>
    </div>
  );
};

export default ComingSoon;
