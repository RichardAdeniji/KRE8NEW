import React, { useState, useRef, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { LuChevronDown } from 'react-icons/lu';
import { useUser } from '../context/UserContext';
import './Navbar.css';

const Navbar = () => {
  const navigate = useNavigate();
  const { isAuthenticated, user, logout } = useUser();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const accountRef = useRef(null);

  const isAdmin =
    user &&
    (['admin', 'super_admin'].includes(user.userType) || user.role === 'admin');

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (accountRef.current && !accountRef.current.contains(e.target)) {
        setAccountOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <header className="navbar">
      <div className="navbar-container">
        <Link to="/" className="navbar-logo">
          <img src="/Logo.png" alt="KRE8 Logo" className="navbar-logo-img" />
          <span className="navbar-logo-text">KRE8</span>
        </Link>

        <nav className="navbar-nav-desktop">
          <Link to="/gigs" className="navbar-link">
            Browse Jobs
          </Link>
          <Link to="/about" className="navbar-link">
            About
          </Link>

          {isAuthenticated ? (
            <div className="navbar-actions-auth" ref={accountRef}>
              <button
                type="button"
                className="navbar-account-trigger"
                onClick={() => setAccountOpen((o) => !o)}
                aria-expanded={accountOpen}
                aria-haspopup="true"
              >
                <span>{user?.fullName?.split(' ')[0] || 'Account'}</span>
                <LuChevronDown className={`navbar-chevron ${accountOpen ? 'open' : ''}`} aria-hidden />
              </button>
              {accountOpen && (
                <div className="navbar-account-dropdown" role="menu">
                  <button
                    type="button"
                    className="navbar-dropdown-item"
                    role="menuitem"
                    onClick={() => {
                      setAccountOpen(false);
                      navigate('/profile');
                    }}
                  >
                    Profile
                  </button>
                  {isAdmin && (
                    <button
                      type="button"
                      className="navbar-dropdown-item navbar-dropdown-item--admin"
                      role="menuitem"
                      onClick={() => {
                        setAccountOpen(false);
                        navigate('/admin/dashboard');
                      }}
                    >
                      Admin dashboard
                    </button>
                  )}
                  <button
                    type="button"
                    className="navbar-dropdown-item navbar-dropdown-item--muted"
                    role="menuitem"
                    onClick={() => {
                      setAccountOpen(false);
                      logout();
                      navigate('/');
                    }}
                  >
                    Log out
                  </button>
                </div>
              )}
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

        <button type="button" className="mobile-menu-toggle" onClick={() => setIsMenuOpen(!isMenuOpen)} aria-label="Toggle menu">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d={isMenuOpen ? 'M18 6L6 18M6 6l12 12' : 'M3 12h18M3 6h18M3 18h18'} />
          </svg>
        </button>
      </div>

      {isMenuOpen && (
        <div className="navbar-mobile-menu">
          <Link to="/gigs" className="mobile-nav-link" onClick={() => setIsMenuOpen(false)}>
            Browse Jobs
          </Link>
          <Link to="/about" className="mobile-nav-link" onClick={() => setIsMenuOpen(false)}>
            About
          </Link>
          {isAuthenticated ? (
            <>
              <Link to="/profile" className="mobile-nav-link" onClick={() => setIsMenuOpen(false)}>
                Profile
              </Link>
              {isAdmin && (
                <Link to="/admin/dashboard" className="mobile-nav-link mobile-nav-link--admin" onClick={() => setIsMenuOpen(false)}>
                  Admin dashboard
                </Link>
              )}
              <button
                type="button"
                className="mobile-nav-link mobile-nav-link--button"
                onClick={() => {
                  setIsMenuOpen(false);
                  logout();
                  navigate('/');
                }}
              >
                Log out
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="mobile-nav-link" onClick={() => setIsMenuOpen(false)}>
                Login
              </Link>
              <Link to="/signup" className="mobile-get-started-btn" onClick={() => setIsMenuOpen(false)}>
                Get Started
              </Link>
            </>
          )}
        </div>
      )}
    </header>
  );
};

export default Navbar;
