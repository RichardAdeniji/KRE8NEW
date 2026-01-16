import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { toast } from 'react-toastify';
import { useUser } from '../context/UserContext';
import NotificationDropdown from './NotificationDropdown';
import './Navbar.css';

const Navbar = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { isAuthenticated, user, logout } = useUser();
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  const handleNavClick = (e, page, path) => {
    e.preventDefault();
    if (isAuthenticated) {
      navigate(path);
    } else {
      toast.warning(`Please log in to access ${page}`);
      setTimeout(() => navigate('/login'), 1500);
    }
  };

  const handlePostGig = (e) => {
    if (!isAuthenticated) {
      e.preventDefault();
      toast.warning('Please log in to post a gig');
      setTimeout(() => navigate('/login', { state: { from: '/create-gig' } }), 1500);
    }
  };

  const requireAuthOrLogin = (targetPath) => {
    if (isAuthenticated) {
      navigate(targetPath);
      return;
    }

    toast.warning('Please log in to continue');
    setTimeout(() => navigate('/login', { state: { from: targetPath } }), 800);
  };

  const handleHome = () => {
    setIsMenuOpen(false);
    navigate('/');
  };

  const handleProfile = () => {
    setIsMenuOpen(false);
    requireAuthOrLogin('/profile');
  };

  const handleSettings = () => {
    setIsMenuOpen(false);
    if (!isAuthenticated) {
      requireAuthOrLogin('/settings');
      return;
    }
    toast.info('Settings coming soon');
  };

  const handleLogout = () => {
    setIsMenuOpen(false);
    logout();
    navigate('/');
  };

  return (
    <header className="navbar">
      <div className="navbar-container">
        <Link to="/" className="navbar-logo">
          <div className="navbar-logo-icon">
            <img src="/Logo.png" alt="KRE8" />
          </div>
          <span className="navbar-logo-text">KRE8 JOBS</span>
        </Link>

        <nav className="navbar-nav">
          <Link to="/" className="navbar-link">
            <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
              <path d="M8 1l7 6v8H1V7l7-6z"/>
            </svg>
            Home
          </Link>
          <Link to="/explore" className="navbar-link">
            <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
              <path d="M8 0a8 8 0 110 16A8 8 0 018 0zm0 1a7 7 0 100 14A7 7 0 008 1z"/>
              <path d="M8 4a4 4 0 110 8 4 4 0 010-8z"/>
            </svg>
            Explore
          </Link>
          <Link to="/gigs" className="navbar-link">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M20 14.66V20a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h5.34"></path>
              <polygon points="18 2 22 6 12 16 8 16 8 12 18 2"></polygon>
            </svg>
            Gigs
          </Link>
        </nav>

        <div className="navbar-actions">
          {isMenuOpen && (
            <div className="navbar-menu-overlay" onClick={() => setIsMenuOpen(false)} />
          )}

          {isMenuOpen && (
            <div className="navbar-menu-panel" role="menu" aria-label="Mobile menu">
              <button className="navbar-menu-item" type="button" role="menuitem" onClick={() => { setIsMenuOpen(false); navigate('/'); }}>Home</button>
              <button className="navbar-menu-item" type="button" role="menuitem" onClick={() => { setIsMenuOpen(false); navigate('/profile'); }}>Profile</button>
              <button className="navbar-menu-item" type="button" role="menuitem" onClick={() => { setIsMenuOpen(false); navigate('/about'); }}>About Us</button>
              <button className="navbar-menu-item" type="button" role="menuitem" onClick={() => { setIsMenuOpen(false); navigate('/contact'); }}>Contact</button>
              <button className="navbar-menu-item" type="button" role="menuitem" onClick={() => { setIsMenuOpen(false); toast.info('Settings coming soon'); }}>Settings</button>
              <div className="navbar-menu-separator" />
              <button className="navbar-menu-item danger" type="button" role="menuitem" onClick={() => { setIsMenuOpen(false); logout(); navigate('/'); }}>Logout</button>
            </div>
          )}

          {isAuthenticated ? (
            <>
              <Link to="/messages" className="navbar-link" title="Messages">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"></path>
                </svg>
              </Link>
              <NotificationDropdown />
              <button
                className="navbar-hamburger"
                type="button"
                aria-label="Open menu"
                aria-expanded={isMenuOpen}
                onClick={() => setIsMenuOpen(!isMenuOpen)}
              >
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                  <line x1="4" y1="7" x2="20" y2="7" />
                  <line x1="4" y1="12" x2="20" y2="12" />
                  <line x1="4" y1="17" x2="20" y2="17" />
                </svg>
              </button>
              <button 
                className="navbar-profile-btn" 
                onClick={() => navigate('/profile')}
                title="View Profile"
              >
                {user?.fullName?.split(' ')[0] || 'Profile'}
              </button>
            </>
          ) : (
            <>
              <button className="navbar-login-btn" onClick={() => navigate('/login', { state: { from: location.pathname } })}>Login</button>
              <button className="navbar-signup-btn" onClick={() => navigate('/signup')}>Sign Up</button>
            </>
          )}
        </div>
      </div>
    </header>
  );
};

export default Navbar;
