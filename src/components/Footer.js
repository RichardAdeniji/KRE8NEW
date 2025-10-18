import React from 'react';
import { Link } from 'react-router-dom';
import { useUser } from '../context/UserContext';
import './Footer.css';

const Footer = () => {
  const { isAuthenticated } = useUser();

  return (
    <footer className="footer">
      <div className="footer-content">
        <div className="footer-logo">
          <Link to="/" className="footer-logo-link">
            <div className="logo-icon">
              <svg width="24" height="24" viewBox="0 0 400 400" fill="none">
                <path d="M240 40 L60 240 L180 240 L140 360 L320 160 L200 160 L240 40 Z" 
                      fill="#00ff88" 
                      stroke="#00ff88" 
                      strokeWidth="8" 
                      strokeLinejoin="miter"/>
              </svg>
            </div>
            <span className="logo-text">KRE8</span>
          </Link>
          <p className="footer-tagline">Connecting talent with opportunity</p>
        </div>
        
        <div className="footer-links">
          <div className="footer-section">
            <h4>Platform</h4>
            <Link to="/explore">Explore</Link>
            <Link to="/gigs">Gigs</Link>
            <Link to="/how-it-works">How it works</Link>
            <Link to="/pricing">Pricing</Link>
          </div>
          
          <div className="footer-section">
            <h4>Company</h4>
            <Link to="/about">About us</Link>
            <Link to="/careers">Careers</Link>
            <Link to="/blog">Blog</Link>
            <Link to="/press">Press</Link>
          </div>
          
          <div className="footer-section">
            <h4>Support</h4>
            <Link to="/help">Help Center</Link>
            <Link to="/contact">Contact Us</Link>
            <Link to="/privacy">Privacy Policy</Link>
            <Link to="/terms">Terms of Service</Link>
          </div>
          
          <div className="footer-newsletter">
            <h4>Stay in the loop</h4>
            <p>Subscribe to our newsletter for updates and tips</p>
            <div className="newsletter-form">
              <input type="email" placeholder="Enter your email" />
              <button type="submit">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <line x1="5" y1="12" x2="19" y2="12"></line>
                  <polyline points="12 5 19 12 12 19"></polyline>
                </svg>
              </button>
            </div>
          </div>
        </div>
      </div>
      
      <div className="footer-bottom">
        <div className="social-links">
          <a href="https://twitter.com" target="_blank" rel="noopener noreferrer" aria-label="Twitter">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="#1DA1F2">
              <path d="M23 3a10.9 10.9 0 0 1-3.14 1.53 4.48 4.48 0 0 0-7.86 3v1A10.66 10.66 0 0 1 3 4s-4 9 5 13a11.64 11.64 0 0 1-7 2c9 5 20 0 20-11.5a4.5 4.5 0 0 0-.08-.83A7.72 7.72 0 0 0 23 3z"/>
            </svg>
          </a>
          <a href="https://instagram.com" target="_blank" rel="noopener noreferrer" aria-label="Instagram">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="url(#instagram-gradient)">
              <rect x="2" y="2" width="20" height="20" rx="5" ry="5"/>
              <circle cx="12" cy="12" r="4" fill="none" stroke="white" strokeWidth="2"/>
              <circle cx="18.5" cy="5.5" r="1.5" fill="white"/>
              <defs>
                <linearGradient id="instagram-gradient" x1="0%" y1="100%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="#FD5949"/>
                  <stop offset="50%" stopColor="#D6249F"/>
                  <stop offset="100%" stopColor="#285AEB"/>
                </linearGradient>
              </defs>
            </svg>
          </a>
          <a href="https://linkedin.com" target="_blank" rel="noopener noreferrer" aria-label="LinkedIn">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="#0A66C2">
              <path d="M20.5 2h-17A1.5 1.5 0 0 0 2 3.5v17A1.5 1.5 0 0 0 3.5 22h17a1.5 1.5 0 0 0 1.5-1.5v-17A1.5 1.5 0 0 0 20.5 2zM8 19H5v-9h3zM6.5 8.25A1.75 1.75 0 1 1 8.3 6.5a1.78 1.78 0 0 1-1.8 1.75zM19 19h-3v-4.74c0-1.42-.6-1.93-1.38-1.93A1.74 1.74 0 0 0 13 14.19V19h-3v-9h2.9v1.3a3.11 3.11 0 0 1 2.7-1.4c1.55 0 3.36.86 3.36 3.66z"/>
            </svg>
          </a>
        </div>
        <p className="copyright">
          © {new Date().getFullYear()}{' '}
          <Link to="/admin-auth" className="copyright-kre8-link">KRE8</Link>
          . All rights reserved.
        </p>
      </div>
    </footer>
  );
};

export default Footer;
