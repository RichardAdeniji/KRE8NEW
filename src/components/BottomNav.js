import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { FaHome, FaPlus, FaWallet } from 'react-icons/fa';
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
 * Mobile only. Order: Home · Create · Wallet · Profile
 */
const BottomNav = () => {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const { user } = useUser();
  const [isMobile, setIsMobile] = useState(isMobileViewport);

  const dropsUser = canAccessDrops(user);

  useEffect(function () {
    function onResize() {
      setIsMobile(isMobileViewport());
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
    navigate(path);
  };

  const isHome = pathname === '/home' || pathname === '/';
  const isProfile =
    pathname === '/profile' || pathname.startsWith('/profile/') || pathname.startsWith('/p/');
  const isCreate = pathname === '/drops/create' || pathname.startsWith('/create-gig');
  const isWallet = pathname === '/wallet' || pathname.startsWith('/wallet/');

  return (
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

      {dropsUser && (
        <button
          type="button"
          className={'bn-item' + (isWallet ? ' bn-item--active' : '')}
          aria-current={isWallet ? 'page' : undefined}
          onClick={function () {
            go('/wallet');
          }}
          aria-label="Wallet"
        >
          <FaWallet className="bn-icon" aria-hidden />
          <span className="bn-label">Wallet</span>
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
    </nav>
  );
};

export default BottomNav;
