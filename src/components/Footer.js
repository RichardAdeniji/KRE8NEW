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
          <span>©{new Date().getFullYear()} KRE8 by MONARCHLTD. All Rights Reserved.</span>
          <span>KRE8® is a registered trademark of MONARCHLTD Limited</span>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
