import React from 'react';
import { Link } from 'react-router-dom';
import { FaInstagram, FaXTwitter, FaEnvelope, FaWhatsapp } from 'react-icons/fa6';
import './Footer.css';

const LOGO_SRC = '/Logo.png?v=20261029';

const LEGAL_LINKS = [
  { to: '/legal', label: 'All legal docs', strong: true },
  { to: '/terms', label: 'Terms of Service' },
  { to: '/privacy', label: 'Privacy Policy' },
  { to: '/guidelines', label: 'Community Guidelines' },
  { to: '/creator-agreement', label: 'Creator Agreement' },
  { to: '/refunds', label: 'Refund Policy' },
  { to: '/payouts', label: 'Payout & Fees' },
  { to: '/copyright', label: 'Copyright Policy' },
  { to: '/age-policy', label: 'Age Policy' },
  { to: '/cookies', label: 'Cookie Policy' },
  { to: '/security', label: 'Security Policy' },
  { to: '/grievance', label: 'Grievance & Contact' },
];

const Footer = () => {
  const year = new Date().getFullYear();

  return (
    <footer className="footer-section" role="contentinfo">
      <div className="footer-container">
        <div className="footer-grid">
          <div className="footer-brand-col">
            <Link to="/" className="footer-brand" aria-label="KRE8 Home">
              <span className="footer-k-mark" aria-hidden="true">
                <img src={LOGO_SRC} alt="" className="footer-logo-img" />
              </span>
            </Link>
            <p className="footer-tagline">Create. Share. Get Paid.</p>
          </div>

          <nav className="footer-nav-col" aria-label="Explore">
            <h3 className="footer-col-title">Explore</h3>
            <ul className="footer-links-list">
              <li>
                <Link to="/blog" className="footer-link">Blog</Link>
              </li>
              <li>
                <Link to="/auth" className="footer-link">Sign Up</Link>
              </li>
            </ul>
          </nav>

          <nav className="footer-nav-col" aria-label="Company">
            <h3 className="footer-col-title">Company</h3>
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
            </ul>
          </nav>

          <nav className="footer-nav-col footer-nav-col--legal" aria-label="Legal">
            <h3 className="footer-col-title">Legal</h3>
            <ul className="footer-links-list">
              {LEGAL_LINKS.map((item) => (
                <li key={item.to}>
                  <Link
                    to={item.to}
                    className={'footer-link' + (item.strong ? ' footer-link--strong' : '')}
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <div className="footer-social-col">
            <h3 className="footer-col-title">Connect</h3>
            <ul className="footer-social-list" aria-label="Contact and social links">
              <li>
                <a
                  href="mailto:use.kre8@gmail.com"
                  className="footer-social-link"
                  aria-label="Email us"
                >
                  <FaEnvelope aria-hidden="true" />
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
                  <FaInstagram aria-hidden="true" />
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
                  <FaXTwitter aria-hidden="true" />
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
                  <FaWhatsapp aria-hidden="true" />
                  <span className="sr-only">WhatsApp</span>
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="footer-bottom">
          <div className="footer-divider" aria-hidden="true" />
          <div className="footer-legal">
            <p className="footer-copyright">
              © {year} KRE8 by MONARCHLTD. All Rights Reserved.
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
