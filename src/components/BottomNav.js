import React, { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { FaHome, FaBars, FaPlus } from 'react-icons/fa';
import { useUser } from '../context/UserContext';
import { canAccessDrops } from '../utils/staff';
import './BottomNav.css';

function initials(name) {
  const parts = String(name || '').trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
}

/**
 * Site-wide bottom navigation (same chrome as the home feed).
 */
const BottomNav = () => {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const { user, isAuthenticated, logout } = useUser();
  const [settingsOpen, setSettingsOpen] = useState(false);

  const dropsUser = canAccessDrops(user);
  const isAdmin =
    user &&
    (['admin', 'super_admin'].includes(user.userType) ||
      user.role === 'admin' ||
      user.role === 'super_admin');

  const homeTo = isAuthenticated && dropsUser ? '/home' : isAuthenticated ? '/home' : '/';
  const isHome =
    pathname === '/home' ||
    (pathname === '/' && isAuthenticated);
  const isCreate =
    pathname === '/drops/create' || pathname.startsWith('/drops/create/');
  const isProfile =
    pathname === '/profile' ||
    pathname.startsWith('/profile/') ||
    pathname.startsWith('/p/');

  const go = (path) => {
    setSettingsOpen(false);
    navigate(path);
  };

  return (
    <>
      <nav className="tt-bottom-nav tt-bottom-nav--global" aria-label="Main">
        <button
          type="button"
          className={'tt-nav-item' + (isHome ? ' tt-nav-item--active' : '')}
          aria-current={isHome ? 'page' : undefined}
          onClick={() => go(homeTo)}
        >
          <FaHome className="tt-nav-icon" aria-hidden />
          <span className="tt-nav-label">Home</span>
        </button>

        {dropsUser ? (
          <button
            type="button"
            className={'tt-nav-item tt-nav-item--create' + (isCreate ? ' tt-nav-item--active' : '')}
            onClick={() => go('/drops/create')}
            aria-label="Create Drop"
            aria-current={isCreate ? 'page' : undefined}
          >
            <span className="tt-nav-create">
              <FaPlus aria-hidden />
            </span>
            <span className="tt-nav-label">Create</span>
          </button>
        ) : null}

        <button
          type="button"
          className={'tt-nav-item' + (isProfile ? ' tt-nav-item--active' : '')}
          aria-current={isProfile ? 'page' : undefined}
          onClick={() => go(isAuthenticated ? '/profile' : '/auth?mode=login')}
        >
          <span className="tt-nav-avatar" aria-hidden>
            {user && user.profilePicture ? (
              <img src={user.profilePicture} alt="" />
            ) : (
              <span className="tt-nav-avatar-fallback">
                {initials(user && user.fullName)}
              </span>
            )}
          </span>
          <span className="tt-nav-label">Profile</span>
        </button>

        <button
          type="button"
          className={'tt-nav-item' + (settingsOpen ? ' tt-nav-item--active' : '')}
          onClick={() => setSettingsOpen((o) => !o)}
          aria-label="Menu"
          aria-expanded={settingsOpen}
        >
          <FaBars className="tt-nav-icon" aria-hidden />
          <span className="tt-nav-label">Menu</span>
        </button>
      </nav>

      {settingsOpen ? (
        <>
          <button
            type="button"
            className="tt-settings-backdrop tt-settings-backdrop--global"
            aria-label="Close menu"
            onClick={() => setSettingsOpen(false)}
          />
          <div className="tt-settings-sheet tt-settings-sheet--global" role="dialog" aria-label="Menu">
            <div className="tt-settings-head">
              <span>Menu</span>
              <button
                type="button"
                className="tt-settings-close"
                aria-label="Close"
                onClick={() => setSettingsOpen(false)}
              >
                ×
              </button>
            </div>
            {isAuthenticated ? (
              <>
                <button type="button" className="tt-settings-item" onClick={() => go('/profile')}>
                  Edit profile
                </button>
                {dropsUser ? (
                  <button type="button" className="tt-settings-item" onClick={() => go('/wallet')}>
                    Wallet
                  </button>
                ) : null}
                {dropsUser ? (
                  <button type="button" className="tt-settings-item" onClick={() => go('/my-drops')}>
                    My Drops
                  </button>
                ) : null}
                {isAdmin ? (
                  <button
                    type="button"
                    className="tt-settings-item"
                    onClick={() => go('/admin/dashboard')}
                  >
                    Admin dashboard
                  </button>
                ) : null}
                <button type="button" className="tt-settings-item" onClick={() => go('/gigs')}>
                  Browse jobs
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
              </>
            ) : (
              <>
                <button type="button" className="tt-settings-item" onClick={() => go('/auth?mode=login')}>
                  Log in
                </button>
                <button type="button" className="tt-settings-item" onClick={() => go('/auth')}>
                  Sign up
                </button>
                <button type="button" className="tt-settings-item" onClick={() => go('/gigs')}>
                  Browse jobs
                </button>
                <button type="button" className="tt-settings-item" onClick={() => go('/about')}>
                  About
                </button>
              </>
            )}
          </div>
        </>
      ) : null}
    </>
  );
};

export default BottomNav;
