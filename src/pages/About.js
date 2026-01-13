import React from 'react';
import Navbar from '../components/Navbar';
import './About.css';

const About = () => {
  return (
    <div>
      <Navbar />
      <div className="about-us-page">
      {/* Our Mission Section */}
      <section className="mission-section">
        <div className="mission-content">
          <h2>Our Mission</h2>
          <p>
            We're building a creator-first freelance marketplace where talented individuals can showcase their
            skills, connect with clients who need their expertise, and earn fairly for their work. KRE8 is where
            opportunities are created, not waited for.
          </p>
        </div>
      </section>

      {/* How It Works Section */}
      <section className="how-it-works-section">
        <h2>How It Works</h2>
        <div className="how-it-works-grid">
          <div className="how-it-works-item">
            <h3>Clients Post Gigs</h3>
            <p>
              Companies and individuals post project opportunities with clear requirements
              and budgets, making it easy to find the right talent.
            </p>
          </div>
          <div className="how-it-works-item">
            <h3>Creators Apply</h3>
            <p>
              Talented freelancers showcase their portfolios, submit proposals, and
              compete for projects that match their expertise.
            </p>
          </div>
          <div className="how-it-works-item">
            <h3>KRE8 Facilitates</h3>
            <p>
              We earn through fair commissions on completed projects, ensuring a
              sustainable platform that benefits everyone.
            </p>
          </div>
        </div>
      </section>

      {/* Our Team Structure Section */}
      <section className="team-structure-section">
        <h2>Our Team Structure</h2>
        <div className="team-grid">
          <div className="team-item">
            <div className="icon-placeholder">
              <svg width="30" height="30" viewBox="0 0 24 24" fill="currentColor">
                <path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"/>
              </svg>
            </div>
            <h3>CEO</h3>
            <h4>Business, Money, Partnerships</h4>
            <p>
              Drives strategic growth, secures funding, and builds key
              relationships with brands and enterprises.
            </p>
          </div>
          <div className="team-item">
            <div className="icon-placeholder">
              <svg width="30" height="30" viewBox="0 0 24 24" fill="currentColor">
                <path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"/>
              </svg>
            </div>
            <h3>CTO</h3>
            <h4>Platform Building & Scaling</h4>
            <p>
              Builds and scales the technology infrastructure, ensuring
              seamless experiences for creators and clients.
            </p>
          </div>
          <div className="team-item">
            <div className="icon-placeholder">
              <svg width="30" height="30" viewBox="0 0 24 24" fill="currentColor">
                <path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"/>
              </svg>
            </div>
            <h3>Creative & Growth</h3>
            <h4>Visibility & User Acquisition</h4>
            <p>
              Drives brand awareness, content strategy, and user
              growth through creative campaigns and marketing.
            </p>
          </div>
          <div className="team-item">
            <div className="icon-placeholder">
              <svg width="30" height="30" viewBox="0 0 24 24" fill="currentColor">
                <path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"/>
              </svg>
            </div>
            <h3>Community & Ops</h3>
            <h4>Support, Moderation, Operations</h4>
            <p>
              Manages community engagement, platform moderation,
              and operational excellence for all users.
            </p>
          </div>
        </div>
      </section>

      {/* Built on Three Pillars Section */}
      <section className="three-pillars-section">
        <h2>Built on Three Pillars</h2>
        <div className="pillars-grid">
          <div className="pillar-item">
            <div className="icon-placeholder">
              <svg width="40" height="40" viewBox="0 0 24 24" fill="currentColor">
                <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/>
              </svg>
            </div>
            <h3>Brand</h3>
            <p>A distinctive identity that resonates with creators and clients alike.</p>
          </div>
          <div className="pillar-item">
            <div className="icon-placeholder">
              <svg width="40" height="40" viewBox="0 0 24 24" fill="currentColor">
                <path d="M16 11c1.66 0 2.99-1.34 2.99-3S17.66 5 16 5c-1.66 0-3 1.34-3 3s1.34 3 3 3zm-8 0c1.66 0 2.99-1.34 2.99-3S9.66 5 8 5C6.34 5 5 6.34 5 8s1.34 3 3 3zm0 2c-2.33 0-7 1.17-7 3.5V19h14v-2.5c0-2.33-4.67-3.5-7-3.5zm8 0c-.29 0-.62.02-.97.05 1.16.84 1.97 1.44 2.97 1.44V19h6v-2.5c0-2.33-4.67-3.5-7-3.5z"/>
              </svg>
            </div>
            <h3>Community</h3>
            <p>A thriving ecosystem of talented creators and ambitious clients.</p>
          </div>
          <div className="pillar-item">
            <div className="icon-placeholder">
              <svg width="40" height="40" viewBox="0 0 24 24" fill="currentColor">
                <path d="M20 6h-2.18c.11-.31.18-.65.18-1a2.996 2.996 0 0 0-5.5-1.65l-.5.67-.5-.68C10.96 2.54 10.05 2 9 2 7.34 2 6 3.34 6 5c0 .35.07.69.18 1H4c-1.11 0-1.99.89-1.99 2L2 19c0 1.11.89 2 2 2h16c1.11 0 2-.89 2-2V8c0-1.11-.89-2-2-2zm-5-2c.55 0 1 .45 1 1s-.45 1-1 1-1-.45-1-1 .45-1 1-1zM9 4c.55 0 1 .45 1 1s-.45 1-1 1-1-.45-1-1 .45-1 1-1z"/>
              </svg>
            </div>
            <h3>Technology</h3>
            <p>Robust infrastructure that powers seamless connections and transactions.</p>
          </div>
        </div>
      </section>
    </div>
    </div>
  );
};

export default About;
