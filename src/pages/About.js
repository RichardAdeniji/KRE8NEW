import React from 'react';
import { Helmet } from 'react-helmet-async';
import Navbar from '../components/Navbar';
import { LuTarget, LuUsers, LuRocket, LuZap, LuShield, LuStar, LuMail, LuMapPin, LuGlobe, LuPhone } from 'react-icons/lu';
import './Contact.css';

const About = () => {
  return (
    <div className="contact-page-wrapper">
      <Helmet>
        <title>About KRE8 - Creator Marketplace</title>
        <meta name="description" content="Learn about KRE8 - the dynamic career ecosystem connecting skilled individuals, freelancers, and job seekers with companies in Nigeria and worldwide." />
        <meta property="og:title" content="About KRE8 - Creator Marketplace" />
        <meta property="og:description" content="Learn about KRE8 - the dynamic career ecosystem connecting skilled individuals, freelancers, and job seekers with companies in Nigeria and worldwide." />
        <meta property="og:url" content="https://kre8.ng/about" />
        <meta name="twitter:title" content="About KRE8 - Creator Marketplace" />
        <meta name="twitter:description" content="Learn about KRE8 - the dynamic career ecosystem connecting skilled individuals, freelancers, and job seekers with companies in Nigeria and worldwide." />
      </Helmet>
      <Navbar />
      <main className="contact-main">
        <div className="contact-container">
          <div className="contact-grid">
            {/* Left Column: Hero Content */}
            <div className="contact-info-col">
              <h1 className="contact-title">About KRE8</h1>
              
              <div className="contact-subtitle">
                <p>We’re building a dynamic career ecosystem where skilled individuals, freelancers, and job seekers can showcase their talents, discover real opportunities, and connect with companies that actually need them.</p>
                
                <p>This isn't just another job board.</p>
                
                <p>It’s a space where people turn their skills into income, grow their careers, and find work that moves them forward.</p>         
        
              </div>

              {/* Core Values */}
              <div className="contact-info-list">
                <div className="info-item">
                  <div className="info-icon-box">
                    <LuTarget />
                  </div>
                  <div className="info-text">
                    <label>Our Mission</label>
                    <span>To connect companies and clients with jobseekers and freelancers, creating a seamless ecosystem where businesses access skilled talent and individuals earn income through their abilities.</span>
                  </div>
                </div>

                <div className="info-item">
                  <div className="info-icon-box">
                    <LuUsers />
                  </div>
                  <div className="info-text">
                    <label>Community</label>
                    <span>A dynamic career ecosystem where talented individuals, jobseekers, freelancers, and companies connect, collaborate, and grow together.</span>
                  </div>
                </div>

                <div className="info-item">
                  <div className="info-icon-box">
                    <LuRocket />
                  </div>
                  <div className="info-text">
                    <label>Innovation</label>
                    <span>Powered by modern technology that simplifies how people connect, collaborate, and get work done faster, smarter, and without unnecessary barriers.</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Right Column: Features */}
            <div className="contact-form-col">
              <div className="contact-card">
                <div className="contact-form-styled">
                  <h3 className="features-title">Why Choose KRE8?</h3>
                  
                  <div className="features-list">
                    <div className="feature-item">
                      <div className="feature-icon">
                        <LuStar />
                      </div>
                      <div className="feature-content">
                        <h4>Efficient Value Exchange</h4>
                        <p>Get access to opportunities and talent without inflated costs or unnecessary middlemen.</p>
                      </div>
                    </div>

                    <div className="feature-item">
                      <div className="feature-icon">
                        <LuUsers />
                      </div>
                      <div className="feature-content">
                        <h4>Collaboration-Driven System</h4>
                        <p>Built to support ongoing partnerships, not just one-time transactions.</p>
                      </div>
                    </div>

                    <div className="feature-item">
                      <div className="feature-icon">
                        <LuZap />
                      </div>
                      <div className="feature-content">
                        <h4>Precision Matching Engine</h4>
                        <p>Find the right jobs or the right people quickly, based on real skills and needs.</p>
                      </div>
                    </div>
                  </div>

                  <div className="contact-info-section">
                    <h4>Get in Touch</h4>
                    <div className="mini-contact-info">
                      <div className="mini-info-item">
                        <LuMail className="mini-icon" />
                        <a href="mailto:use.kre8@gmail.com">use.kre8@gmail.com</a>
                      </div>
                      <div className="mini-info-item">
                        <LuPhone className="mini-icon" />
                        <span>07054304225</span>
                      </div>
                      <div className="mini-info-item">
                        <LuMapPin className="mini-icon" />
                        <span>Abuja, Nigeria</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* CTA Card - Moved to bottom */}
            <div className="cta-card">
              <div className="cta-content">
                <h4>Ready to KRE8 your path?</h4>
                <p>Join a community of thousands already building their career on kre8</p>
                <div className="cta-buttons">
                  <button className="cta-button cta-button-primary" onClick={() => window.location.href = '/auth'}>
                    Sign Up
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <line x1="5" y1="12" x2="19" y2="12"></line>
                      <polyline points="12 5 19 12 12 19"></polyline>
                    </svg>
                  </button>
                  <button className="cta-button cta-button-secondary" onClick={() => window.location.href = '/login'}>
                    Login
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};

export default About;
