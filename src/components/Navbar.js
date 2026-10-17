import React, { useState, useRef, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { LuChevronDown } from 'react-icons/lu';
import { useUser } from '../context/UserContext';
import { isStaff } from '../utils/staff';
import './Navbar.css';

const Navbar = () => {
  const navigate = useNavigate();
  const { isAuthenticated, user, logout } = useUser();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const accountRef = useRef(null);

  const staff = isStaff(user);
  const isAdmin =
    user &&
    (['admin', 'super_admin'].includes(user.userType) || user.role === 'admin');

  const homeTo = isAuthenticated ? '/home' : '/';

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
    <header className={`navbar ${isMenuOpen ? 'mobile-menu-open' : ''} ${accountOpen ? 'account-dropdown-open' : ''}`}>
      <div className="navbar-wrapper">
        <div className="navbar-container">
          <Link to={homeTo} className="navbar-logo">
            <img src="/Logo.png" alt="KRE8 Logo" className="navbar-logo-image" />
            <span className="navbar-logo-text">KRE8</span>
          </Link>

          <nav className="navbar-nav-desktop">
            {isAuthenticated && (
              <>
                <Link to="/home" className="navbar-link">
                  Home
                </Link>
                <span className="navbar-separator">·</span>
              </>
            )}
            {!staff && (
              <>
                <Link to="/gigs" className="navbar-link">
                  Browse Jobs
                </Link>
                <span className="navbar-separator">·</span>
                <Link to="/browse-creatives" className="navbar-link">
                  Browse Creatives
                </Link>
                <span className="navbar-separator">·</span>
              </>
            )}
            {staff && (
              <>
                <Link to="/drops" className="navbar-link">
                  Drops
                </Link>
                <span className="navbar-separator">·</span>
                <Link to="/library" className="navbar-link">
                  Library
                </Link>
                <span className="navbar-separator">·</span>
              </>
            )}
            <Link to="/blog" className="navbar-link">
              Blog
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
                    {staff && (
                      <button
                        type="button"
                        className="navbar-dropdown-item"
                        role="menuitem"
                        onClick={() => {
                          setAccountOpen(false);
                          navigate('/my-drops');
                        }}
                      >
                        My Drops
                      </button>
                    )}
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
              <div className="navbar-auth-buttons">
                <Link to="/auth?mode=login" className="navbar-login-btn">
                  Login
                </Link>
                <Link to="/auth" className="navbar-signup-btn">
                  Sign Up
                </Link>
              </div>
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
            {isAuthenticated && (
              <Link to="/home" className="mobile-nav-link" onClick={() => setIsMenuOpen(false)}>
                Home
              </Link>
            )}
            {!staff && (
              <>
                <Link to="/gigs" className="mobile-nav-link" onClick={() => setIsMenuOpen(false)}>
                  Browse Jobs
                </Link>
                <Link to="/browse-creatives" className="mobile-nav-link" onClick={() => setIsMenuOpen(false)}>
                  Browse Creatives
                </Link>
              </>
            )}
            {staff && (
              <>
                <Link to="/drops" className="mobile-nav-link" onClick={() => setIsMenuOpen(false)}>
                  Drops
                </Link>
                <Link to="/library" className="mobile-nav-link" onClick={() => setIsMenuOpen(false)}>
                  Library
                </Link>
              </>
            )}
            <Link to="/blog" className="mobile-nav-link" onClick={() => setIsMenuOpen(false)}>
              Blog
            </Link>
            {isAuthenticated ? (
              <>
                <Link to="/profile" className="mobile-nav-link" onClick={() => setIsMenuOpen(false)}>
                  Profile
                </Link>
                {staff && (
                  <Link to="/my-drops" className="mobile-nav-link" onClick={() => setIsMenuOpen(false)}>
                    My Drops
                  </Link>
                )}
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
                <Link to="/auth?mode=login" className="mobile-nav-link" onClick={() => setIsMenuOpen(false)}>
                  Login
                </Link>
                <Link to="/auth" className="mobile-nav-link mobile-nav-link--primary" onClick={() => setIsMenuOpen(false)}>
                  Sign Up
                </Link>
              </>
            )}
          </div>
        )}
      </div>
    </header>
  );
};

export default Navbar;
