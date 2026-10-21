import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { FaHome, FaBook, FaCog } from 'react-icons/fa';
import { useUser } from '../context/UserContext';
import { canAccessDrops } from '../utils/staff';
import './drops/drops-shared.css';
import './HomeFeedPage.css';

function initials(name = '') {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

/**
 * Temporary slim HomeFeedPage while full feed module is restored.
 * - Unauthenticated → login gate
 * - Creative (no drops access) → Coming soon + bottom nav
 * - Staff → full feed is re-enabled in follow-up; for now same shell with staff note
 */
const HomeFeedPage = () => {
  const navigate = useNavigate();
  const { user, isAuthenticated, loading: authLoading, logout } = useUser();
  const dropsUser = canAccessDrops(user);
  const [settingsOpen, setSettingsOpen] = useState(false);

  const go = (path) => {
    setSettingsOpen(false);
    navigate(path);
  };

  if (authLoading) {
    return (
      <div className="home-feed-page">
        <div className="tt-empty">Loading…</div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="home-feed-page">
        <div className="tt-gate">
          <h1 className="drops-headline">Sign in to open your feed</h1>
          <p className="drops-lead">Your home is where new Drops land.</p>
          <Link to="/auth?mode=login" className="drops-btn drops-btn-primary">
            Log in
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="home-feed-page">
      <Helmet>
        <title>Home</title>
      </Helmet>
      <div className="tt-shell">
        <div className="tt-coming-soon">
          <p className="tt-coming-soon-kicker">{dropsUser ? 'Staff pilot' : 'Coming soon'}</p>
          <h1 className="tt-coming-soon-title">
            {dropsUser ? 'Feed loading next deploy' : 'Your feed is almost here'}
          </h1>
          <p className="tt-coming-soon-body">
            {dropsUser
              ? 'Full TikTok-style feed is being restored. Use Profile, Library, and Admin from the nav.'
              : 'Drops is in a staff pilot. As a Creative you are set — the full feed opens on this same home next.'}
          </p>
          <div className="tt-coming-soon-actions">
            <button type="button" className="tt-btn tt-btn--primary" onClick={() => go('/profile')}>
              Open profile
            </button>
            <button type="button" className="tt-btn" onClick={() => go('/library')}>
              Library
            </button>
          </div>
        </div>

        <nav className="tt-bottom-nav" aria-label="Main">
          <button type="button" className="tt-nav-item tt-nav-item--active" aria-current="page">
            <FaHome className="tt-nav-icon" aria-hidden />
            <span className="tt-nav-label">Home</span>
          </button>
          <button type="button" className="tt-nav-item" onClick={() => go('/library')}>
            <FaBook className="tt-nav-icon" aria-hidden />
            <span className="tt-nav-label">Library</span>
          </button>
          <button type="button" className="tt-nav-item" onClick={() => go('/profile')}>
            <span className="tt-nav-avatar" aria-hidden>
              {user?.profilePicture ? (
                <img src={user.profilePicture} alt="" />
              ) : (
                <span className="tt-nav-avatar-fallback">{initials(user?.fullName)}</span>
              )}
            </span>
            <span className="tt-nav-label">Profile</span>
          </button>
          <button
            type="button"
            className={`tt-nav-item${settingsOpen ? ' tt-nav-item--active' : ''}`}
            onClick={() => setSettingsOpen((o) => !o)}
          >
            <FaCog className="tt-nav-icon" aria-hidden />
            <span className="tt-nav-label">Settings</span>
          </button>
        </nav>

        {settingsOpen && (
          <>
            <button
              type="button"
              className="tt-settings-backdrop"
              aria-label="Close settings"
              onClick={() => setSettingsOpen(false)}
            />
            <div className="tt-settings-sheet" role="dialog" aria-label="Settings">
              <div className="tt-settings-head">
                <span>Settings</span>
                <button
                  type="button"
                  className="tt-settings-close"
                  aria-label="Close"
                  onClick={() => setSettingsOpen(false)}
                >
                  ×
                </button>
              </div>
              <button type="button" className="tt-settings-item" onClick={() => go('/profile')}>
                Edit profile
              </button>
              <button type="button" className="tt-settings-item" onClick={() => go('/wallet')}>
                Wallet
              </button>
              <button type="button" className="tt-settings-item" onClick={() => go('/privacy')}>
                Help
              </button>
              <button
                type="button"
                className="tt-settings-item tt-settings-item--muted"
                onClick={() => {
                  setSettingsOpen(false);
                  logout();
                  navigate('/');
                }}
              >
                Log out
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default HomeFeedPage;
