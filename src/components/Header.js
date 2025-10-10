import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import { useUser } from '../context/UserContext';
import './Header.css';

const Header = () => {
  const navigate = useNavigate();
  const { isAuthenticated, user } = useUser();

  const handleNavClick = (e, page) => {
    e.preventDefault();
    if (isAuthenticated) {
      toast.info(`${page} page coming soon!`);
    } else {
      toast.warning(`Please log in to access ${page}`);
      setTimeout(() => navigate('/login'), 1500);
    }
  };

  return (
    <header className="header">
      <div className="header-container">
        <Link to="/" className="logo">
          <div className="logo-icon">
            <svg width="32" height="32" viewBox="0 0 400 400" fill="none">
              {/* Main lightning bolt in bright green */}
              <path d="M240 40 L60 240 L180 240 L140 360 L320 160 L200 160 L240 40 Z" 
                    fill="#00ff88" 
                    stroke="#00ff88" 
                    strokeWidth="8" 
                    strokeLinejoin="miter"/>
              {/* Orange accent */}
              <ellipse cx="280" cy="110" rx="20" ry="15" fill="#ff6b35" transform="rotate(-30 280 110)"/>
            </svg>
          </div>
          <span className="logo-text">KRE8</span>
        </Link>
        
        <nav className="nav">
          <Link to="/" className="nav-link">
            <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
              <path d="M8 1l7 6v8H1V7l7-6z"/>
            </svg>
            Home
          </Link>
          <a href="#explore" className="nav-link" onClick={(e) => handleNavClick(e, 'Explore')}>
            <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
              <path d="M8 1l2 5h5l-4 3 2 5-5-3-5 3 2-5-4-3h5l2-5z"/>
            </svg>
            Explore
          </a>
          <a href="#gigs" className="nav-link" onClick={(e) => handleNavClick(e, 'Gigs')}>
            <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
              <path d="M2 2h12v3H2V2zm0 5h12v7H2V7z"/>
            </svg>
            Gigs
          </a>
        </nav>

        <div className="header-actions">
          {isAuthenticated ? (
            <>
              <button className="profile-btn" onClick={() => navigate('/profile')}>
                <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
                  <circle cx="8" cy="5" r="3"/>
                  <path d="M2 14c0-3.3 2.7-6 6-6s6 2.7 6 6"/>
                </svg>
                {user?.fullName?.split(' ')[0] || 'Profile'}
              </button>
            </>
          ) : (
            <>
              <button className="login-btn" onClick={() => navigate('/login')}>Login</button>
              <button className="signup-btn" onClick={() => navigate('/signup')}>Sign Up</button>
            </>
          )}
        </div>
      </div>
    </header>
  );
};

export default Header;
