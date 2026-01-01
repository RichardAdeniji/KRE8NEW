import React from 'react';
import { Link } from 'react-router-dom';
import { FaFacebookF, FaYoutube, FaTiktok, FaInstagram, FaTwitter, FaLinkedinIn, FaPinterestP } from 'react-icons/fa';
import './Footer.css';

const Footer = () => {
  return (
    <footer className="footer">
      <div className="footer-top">
        <div className="footer-section">
          <h4>For Creators</h4>
          <Link to="/freelancers/signup">Become a Creator</Link>
          <Link to="/freelancers/benefits">Creator Benefits</Link>
          <Link to="/freelancers/resources">Resources</Link>
          <Link to="/freelancers/success-stories">Success Stories</Link>
        </div>
        
        <div className="footer-section">
          <h4>For Clients</h4>
          <Link to="/hire">Hire Creators</Link>
          <Link to="/how-it-works">How It Works</Link>
          <Link to="/pricing">Pricing</Link>
          <Link to="/testimonials">Testimonials</Link>
        </div>
        
        <div className="footer-section">
          <h4>Resources</h4>
          <Link to="/blog">Blog</Link>
          <Link to="/help-center">Help Center</Link>
          <Link to="/tutorials">Tutorials</Link>
          <Link to="/webinars">Webinars</Link>
        </div>
        
        <div className="footer-section">
          <h4>Company</h4>
          <Link to="/about">About Us</Link>
          <Link to="/careers">Careers</Link>
          <Link to="/press">Press</Link>
          <Link to="/contact">Contact Us</Link>
        </div>
        
        <div className="footer-brand">
          <div className="footer-logo">
            <Link to="/" className="footer-logo-link" style={{
              display: 'flex',
              alignItems: 'center',
              textDecoration: 'none',
              color: 'inherit'
            }}>
              <img 
                src="/Logo.png" 
                alt="KRE8 Logo" 
                style={{
                  height: '40px',
                  width: 'auto',
                  marginRight: '12px'
                }}
              />
              <span style={{
                fontSize: '1.75rem',
                fontWeight: 800,
                letterSpacing: '-0.5px',
                color: '#ffffff',
                lineHeight: 1
              }}>KRE8</span>
            </Link>
          </div>
          <p className="footer-tagline">Empowering freelancers and connecting them with global opportunities. Join the KRE8 community today!</p>
          <div className="location-selector">
            <span>Nigeria</span>
            <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor">
              <path d="M7 10l5 5 5-5z" />
            </svg>
          </div>
        </div>
      </div>
      
      <div className="footer-divider"></div>
      
      <div className="footer-bottom">
        <div className="social-links">
          <a href="https://facebook.com" target="_blank" rel="noopener noreferrer" aria-label="Facebook">
            <FaFacebookF />
          </a>
          <a href="https://youtube.com" target="_blank" rel="noopener noreferrer" aria-label="YouTube">
            <FaYoutube />
          </a>
          <a href="https://tiktok.com" target="_blank" rel="noopener noreferrer" aria-label="TikTok">
            <FaTiktok />
          </a>
          <a href="https://instagram.com" target="_blank" rel="noopener noreferrer" aria-label="Instagram">
            <FaInstagram />
          </a>
          <a href="https://twitter.com" target="_blank" rel="noopener noreferrer" aria-label="Twitter">
            <FaTwitter />
          </a>
          <a href="https://linkedin.com" target="_blank" rel="noopener noreferrer" aria-label="LinkedIn">
            <FaLinkedinIn />
          </a>
          <a href="https://pinterest.com" target="_blank" rel="noopener noreferrer" aria-label="Pinterest">
            <FaPinterestP />
          </a>
        </div>
        
        <div className="copyright">
          <span>©{new Date().getFullYear()} KRE8 by LegionNG. All Rights Reserved.</span>
          <span>KRE8® is a registered trademark of LegionNG Limited</span>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
