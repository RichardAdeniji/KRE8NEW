import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { FaHome, FaBars, FaPlus } from 'react-icons/fa';
import { useUser } from '../context/UserContext';
import { canAccessDrops } from '../utils/staff';
import './BottomNav.css';

function initials(name) {
  var parts = String(name || '').trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
}

function isMobileViewport() {
  return typeof window !== 'undefined' && window.innerWidth < 768;
}

/**
 * Site-wide bottom nav — same chrome as the home feed.
 * Mobile only. Used on outer pages (home keeps its local copy).
 */
const BottomNav = () => {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const { user, logout } = useUser();
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [isMobile, setIsMobile] = useState(isMobileViewport);

  const dropsUser = canAccessDrops(user);
  const isAdmin =
    user &&
    (['admin', 'super_admin'].indexOf(user.userType) !== -1 ||
      user.role === 'admin' ||
      user.role === 'super_admin');

  useEffect(function () {
    function onResize() {
      var mobile = isMobileViewport();
      setIsMobile(mobile);
      if (!mobile) setSettingsOpen(false);
    }
    window.addEventListener('resize', onResize);
    return function () {
      window.removeEventListener('resize', onResize);
    };
  }, []);

  useEffect(
    function () {
      if (!isMobile) {
        document.body.classList.remove('has-bottom-nav');
        return undefined;
      }
      document.body.classList.add('has-bottom-nav');
      return function () {
        document.body.classList.remove('has-bottom-nav');
      };
    },
    [isMobile]
  );

  if (!isMobile) return null;

  const go = function (path) {
    setSettingsOpen(false);
    navigate(path);
  };

  const isHome = pathname === '/home' || pathname === '/';
  const isProfile =
    pathname === '/profile' || pathname.startsWith('/profile/') || pathname.startsWith('/p/');
  const isCreate = pathname === '/drops/create' || pathname.startsWith('/create-gig');

  return (
    <>
      <nav className="bn-bar" aria-label="Main">
        <button
          type="button"
          className={'bn-item' + (isHome ? ' bn-item--active' : '')}
          aria-current={isHome ? 'page' : undefined}
          onClick={function () {
            go(dropsUser ? '/home' : '/');
          }}
        >
          <FaHome className="bn-icon" aria-hidden />
          <span className="bn-label">Home</span>
        </button>

        {dropsUser && (
          <button
            type="button"
            className={'bn-item' + (isCreate ? ' bn-item--active' : '')}
            onClick={function () {
              go('/drops/create');
            }}
            aria-label="Create Drop"
          >
            <FaPlus className="bn-icon" aria-hidden />
            <span className="bn-label">Create</span>
          </button>
        )}

        <button
          type="button"
          className={'bn-item' + (isProfile ? ' bn-item--active' : '')}
          aria-current={isProfile ? 'page' : undefined}
          onClick={function () {
            go('/profile');
          }}
        >
          <span className="bn-avatar" aria-hidden>
            {user && user.profilePicture ? (
              <img src={user.profilePicture} alt="" />
            ) : (
              <span className="bn-avatar-fallback">{initials(user && user.fullName)}</span>
            )}
          </span>
          <span className="bn-label">Profile</span>
        </button>

        <button
          type="button"
          className={'bn-item' + (settingsOpen ? ' bn-item--active' : '')}
          onClick={function () {
            setSettingsOpen(function (o) {
              return !o;
            });
          }}
          aria-label="Menu"
          aria-expanded={settingsOpen}
        >
          <FaBars className="bn-icon" aria-hidden />
          <span className="bn-label">Menu</span>
        </button>
      </nav>

      {settingsOpen && (
        <>
          <button
            type="button"
            className="bn-backdrop"
            aria-label="Close menu"
            onClick={function () {
              setSettingsOpen(false);
            }}
          />
          <div className="bn-sheet" role="dialog" aria-label="Menu">
            <div className="bn-sheet-head">
              <span>Menu</span>
              <button
                type="button"
                className="bn-sheet-close"
                aria-label="Close"
                onClick={function () {
                  setSettingsOpen(false);
                }}
              >
                ×
              </button>
            </div>
            <button
              type="button"
              className="bn-sheet-item"
              onClick={function () {
                go('/profile');
              }}
            >
              Edit profile
            </button>
            {dropsUser && (
              <button
                type="button"
                className="bn-sheet-item"
                onClick={function () {
                  go('/wallet');
                }}
              >
                Wallet
              </button>
            )}
            {isAdmin && (
              <button
                type="button"
                className="bn-sheet-item"
                onClick={function () {
                  go('/admin/dashboard');
                }}
              >
                Admin dashboard
              </button>
            )}
            <button
              type="button"
              className="bn-sheet-item"
              onClick={function () {
                go('/privacy');
              }}
            >
              Help
            </button>
            <button
              type="button"
              className="bn-sheet-item bn-sheet-item--muted"
              onClick={function () {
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
    </>
  );
};

export default BottomNav;
