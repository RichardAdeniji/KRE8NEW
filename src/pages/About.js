import React from 'react';
import Navbar from '../components/Navbar';
import { LuTarget, LuUsers, LuRocket, LuMail, LuMapPin, LuGlobe, LuStar, LuShield, LuZap } from 'react-icons/lu';
import './Contact.css';

const About = () => {
  return (
    <div className="contact-page-wrapper">
      <Navbar />
      <main className="contact-main">
        <div className="contact-container">
          <div className="contact-grid">
            {/* Left Column: Hero Content */}
            <div className="contact-info-col">
              <h1 className="contact-title">About KRE8</h1>
              <p className="contact-subtitle">
                We're building a creator-first freelance marketplace where talented individuals can showcase their
                skills, connect with clients who need their expertise, and earn fairly for their work.
              </p>

              {/* Core Values */}
              <div className="contact-info-list">
                <div className="info-item">
                  <div className="info-icon-box">
                    <LuTarget />
                  </div>
                  <div className="info-text">
                    <label>Our Mission</label>
                    <span>Empower creators to earn fairly while helping clients find the perfect talent for their projects</span>
                  </div>
                </div>

                <div className="info-item">
                  <div className="info-icon-box">
                    <LuUsers />
                  </div>
                  <div className="info-text">
                    <label>Community</label>
                    <span>A thriving ecosystem of talented creators and ambitious clients working together</span>
                  </div>
                </div>

                <div className="info-item">
                  <div className="info-icon-box">
                    <LuRocket />
                  </div>
                  <div className="info-text">
                    <label>Innovation</label>
                    <span>Modern technology powering seamless connections and secure transactions</span>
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
                        <h4>Fair Pricing</h4>
                        <p>Transparent fees and competitive rates ensure creators keep more of what they earn</p>
                      </div>
                    </div>

                    <div className="feature-item">
                      <div className="feature-icon">
                        <LuShield />
                      </div>
                      <div className="feature-content">
                        <h4>Secure Platform</h4>
                        <p>Escrow payments and verified profiles protect both creators and clients</p>
                      </div>
                    </div>

                    <div className="feature-item">
                      <div className="feature-icon">
                        <LuZap />
                      </div>
                      <div className="feature-content">
                        <h4>Fast Matching</h4>
                        <p>Smart algorithms connect the right talent with the right opportunities quickly</p>
                      </div>
                    </div>
                  </div>

                  <div className="contact-info-section">
                    <h4>Get in Touch</h4>
                    <div className="mini-contact-info">
                      <div className="mini-info-item">
                        <LuMail className="mini-icon" />
                        <span>hello@kre8.com</span>
                      </div>
                      <div className="mini-info-item">
                        <LuMapPin className="mini-icon" />
                        <span>San Francisco, CA</span>
                      </div>
                      <div className="mini-info-item">
                        <LuGlobe className="mini-icon" />
                        <span>@kre8 on all platforms</span>
                      </div>
                    </div>
                  </div>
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
