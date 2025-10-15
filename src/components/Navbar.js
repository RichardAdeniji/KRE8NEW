import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import { useUser } from '../context/UserContext';
import NotificationDropdown from './NotificationDropdown';
import './Navbar.css';

const Navbar = () => {
  const navigate = useNavigate();
  const { isAuthenticated, user } = useUser();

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

  return (
    <header className="navbar">
      <div className="navbar-container">
        <Link to="/" className="navbar-logo">
          <div className="navbar-logo-icon">
            <svg width="24" height="24" viewBox="0 0 400 400" fill="none">
              <path d="M240 40 L60 240 L180 240 L140 360 L320 160 L200 160 L240 40 Z" 
                    fill="#00ff88" 
                    stroke="#00ff88" 
                    strokeWidth="8" 
                    strokeLinejoin="miter"/>
            </svg>
          </div>
          <span className="navbar-logo-text">KRE8</span>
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
          {isAuthenticated ? (
            <>
              <NotificationDropdown />
              <button className="navbar-profile-btn" onClick={() => navigate('/profile')}>
                <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
                  <circle cx="8" cy="5" r="3"/>
                  <path d="M2 14c0-3.3 2.7-6 6-6s6 2.7 6 6"/>
                </svg>
                {user?.fullName?.split(' ')[0] || 'Profile'}
              </button>
            </>
          ) : (
            <>
              <button className="navbar-login-btn" onClick={() => navigate('/login')}>Login</button>
              <button className="navbar-signup-btn" onClick={() => navigate('/signup')}>Sign Up</button>
            </>
          )}
        </div>
      </div>
    </header>
  );
};

export default Navbar;
