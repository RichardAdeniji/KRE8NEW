import React from 'react';
import { Link } from 'react-router-dom';
import { FaInstagram, FaXTwitter, FaEnvelope, FaWhatsapp } from 'react-icons/fa6';
import './Footer.css';

const Footer = () => {
  const year = new Date().getFullYear();

  return (
    <footer className="footer-section" role="contentinfo">
      <div className="footer-container">
        <div className="footer-grid">
          {/* Left: Brand mark + tagline */}
          <div className="footer-brand-col">
            <Link to="/" className="footer-brand" aria-label="KRE8 Home">
              <span className="footer-k-mark" aria-hidden>
                <img src="/Logo.png" alt="KRE8 Logo" className="footer-logo-img" />
              </span>
              <span className="footer-brand-name">KRE8</span>
            </Link>
            <p className="footer-tagline">
              Create. Collaborate. Cash Out.
            </p>
          </div>

          {/* Links */}
          <nav className="footer-links-col" aria-label="Site navigation">
            <ul className="footer-links-list">
              <li>
                <Link to="/about" className="footer-link">About Us</Link>
              </li>
              <li>
                <Link to="/meet-the-team" className="footer-link">Meet the Team</Link>
              </li>
              <li>
                <Link to="/contact" className="footer-link">Contact</Link>
              </li>
              <li>
                <Link to="/terms" className="footer-link">Terms</Link>
              </li>
            </ul>
          </nav>

          {/* Socials + contact */}
          <div className="footer-social-col">
            <ul className="footer-social-list" aria-label="Contact and social links">
              <li>
                <a
                  href="mailto:use.kre8@gmail.com"
                  className="footer-social-link"
                  aria-label="Email us"
                >
                  <FaEnvelope aria-hidden />
                  <span className="sr-only">Email</span>
                </a>
              </li>
              <li>
                <a
                  href="https://instagram.com/try.kre8"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="footer-social-link"
                  aria-label="Visit our Instagram"
                >
                  <FaInstagram aria-hidden />
                  <span className="sr-only">Instagram</span>
                </a>
              </li>
              <li>
                <a
                  href="https://x.com/usekre8"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="footer-social-link"
                  aria-label="Visit us on X"
                >
                  <FaXTwitter aria-hidden />
                  <span className="sr-only">X</span>
                </a>
              </li>
              <li>
                <a
                  href="https://wa.me/2347054304225"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="footer-social-link"
                  aria-label="Chat on WhatsApp"
                >
                  <FaWhatsapp aria-hidden />
                  <span className="sr-only">WhatsApp</span>
                </a>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom copyright bar */}
        <div className="footer-bottom">
          <div className="footer-divider" aria-hidden />
          <div className="footer-legal">
            <p className="footer-copyright">
              ©{year} KRE8 by MONARCHLTD. All Rights Reserved.
            </p>
            <p className="footer-trademark">
              KRE8® is a registered trademark of MONARCHLTD Limited.
            </p>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
