import React from 'react';
import { Link } from 'react-router-dom';
import { FaInstagram, FaTwitter, FaEnvelope, FaWhatsapp } from 'react-icons/fa';
import './Footer.css';

const Footer = () => {
  return (
    <footer className="footer">
      <div className="footer-content">
        {/* All Links on Horizontal Line */}
        <div className="footer-section links-section">
          <div className="footer-links">
            <Link to="/about" className="footer-link">About Us</Link>
            <Link to="/meet-the-team" className="footer-link">Meet the Team</Link>
            <Link to="/contact" className="footer-link">Contact</Link>
            <Link to="/terms" className="footer-link">Terms of Service</Link>
          </div>
        </div>

        {/* Social Links - Centered */}
        <div className="footer-section social-section">
          <div className="social-links">
            <a href="mailto:use.kre8@gmail.com" aria-label="Email">
              <FaEnvelope />
            </a>
            <a href="https://www.instagram.com/try.kre8/" target="_blank" rel="noopener noreferrer" aria-label="Instagram">
              <FaInstagram />
            </a>
            <a href="https://x.com/usekre8" target="_blank" rel="noopener noreferrer" aria-label="Twitter">
              <FaTwitter />
            </a>
            <a href="https://wa.me/2347054304225" target="_blank" rel="noopener noreferrer" aria-label="WhatsApp">
              <FaWhatsapp />
            </a>
          </div>
        </div>

        {/* Copyright */}
        <div className="footer-section copyright-section">
          <div className="copyright">
            <span>©{new Date().getFullYear()} KRE8 by MONARCHLTD. All Rights Reserved.</span>
            <span>KRE8® is a registered trademark of MONARCHLTD Limited</span>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
