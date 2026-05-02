import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useUser } from '../context/UserContext';
import './Navbar.css';

const Navbar = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { isAuthenticated, user, logout } = useUser();
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  const requireAuthOrLogin = (targetPath) => {
    if (isAuthenticated) {
      navigate(targetPath);
      return;
    }
    navigate('/login', { state: { from: targetPath } });
  };

  return (
    <header className="navbar">
      <div className="navbar-container">
        <Link to="/" className="navbar-logo">
          <img src="/Logo.png" alt="KRE8 Logo" className="navbar-logo-img" />
          <span className="navbar-logo-text">KRE8</span>
        </Link>

        <nav className="navbar-nav-desktop">
          <Link to="/gigs" className="navbar-link">Browse Jobs</Link>
          <Link to="/hire-talent" className="navbar-link">Hire Talent</Link>
          <Link to="/about" className="navbar-link">About</Link>
          
          {isAuthenticated ? (
            <div className="navbar-actions-auth">
              <button 
                className="navbar-profile-btn" 
                onClick={() => navigate('/profile')}
              >
                {user?.fullName?.split(' ')[0] || 'Profile'}
              </button>
            </div>
          ) : (
            <Link to="/signup" className="get-started-btn">
              Get Started
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <line x1="5" y1="12" x2="19" y2="12"></line>
                <polyline points="12 5 19 12 12 19"></polyline>
              </svg>
            </Link>
          )}
        </nav>

        <button className="mobile-menu-toggle" onClick={() => setIsMenuOpen(!isMenuOpen)}>
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d={isMenuOpen ? "M18 6L6 18M6 6l12 12" : "M3 12h18M3 6h18M3 18h18"} />
          </svg>
        </button>
      </div>

      {isMenuOpen && (
        <div className="navbar-mobile-menu">
          <Link to="/gigs" className="mobile-nav-link" onClick={() => setIsMenuOpen(false)}>Browse Jobs</Link>
          <Link to="/hire-talent" className="mobile-nav-link" onClick={() => setIsMenuOpen(false)}>Hire Talent</Link>
          <Link to="/about" className="mobile-nav-link" onClick={() => setIsMenuOpen(false)}>About</Link>
          {isAuthenticated ? (
            <>
              <Link to="/profile" className="mobile-nav-link" onClick={() => setIsMenuOpen(false)}>Profile</Link>
            </>
          ) : (
            <>
              <Link to="/login" className="mobile-nav-link" onClick={() => setIsMenuOpen(false)}>Login</Link>
              <Link to="/signup" className="mobile-get-started-btn" onClick={() => setIsMenuOpen(false)}>Get Started</Link>
            </>
          )}
        </div>
      )}
    </header>
  );
};

export default Navbar;
