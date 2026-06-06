import React from 'react';
import { Helmet } from 'react-helmet-async';
import Navbar from '../components/Navbar';
import './Founders.css';
import { LuUsers, LuGlobe, LuHeart, LuSparkles } from 'react-icons/lu';

const founders = [
  {
    id: 1,
    name: 'Richard Adeniji',
    role: 'Founder, CEO & CTO',
    bio: 'Richard leads KRE8’s vision, product development, and technology strategy. As both CEO and CTO, he drives the platform’s innovation end-to-end while ensuring KRE8 delivers cutting-edge solutions that connect talent with opportunity at scale.',
    image: null,
    social: {
      linkedin: '#',
      twitter: '#'
    }
  },
  {
    id: 2,
    name: 'Tobore Ebiai',
    role: 'Co-Founder & COO',
    bio: 'Tobore oversees daily operations, strategic execution, and organizational processes that keep KRE8 running smoothly. His leadership in partnerships and scalability ensures the platform grows efficiently and sustainably.',
    image: null,
    social: {
      linkedin: '#',
      twitter: '#'
    }
  },
  {
    id: 3,
    name: 'Chukwuemeka Okoroukwu Peter',
    role: 'Chief Marketing Officer',
    bio: 'Emeka leads KRE8’s marketing, branding, PR, and community efforts. He’s the individual behind KRE8’s public identity, driving user acquisition, brand awareness, and positioning KRE8 as the premium career and opportunity platform.',
    image: null,
    social: {
      linkedin: '#',
      twitter: '#'
    }
  }
];

const Founders = () => {
  return (
    <div className="founders-page">
      <Helmet>
        <title>Founders - Meet the team behind KRE8</title>
        <meta name="description" content="Meet the founding team behind KRE8 - Richard Adeniji (CEO & CTO), Tobore Ebiai (COO), and Chukwuemeka Okoroukwu Peter (CMO)." />
        <meta property="og:title" content="Founders - Meet the team behind KRE8" />
        <meta property="og:description" content="Meet the founding team behind KRE8 - Richard Adeniji (CEO & CTO), Tobore Ebiai (COO), and Chukwuemeka Okoroukwu Peter (CMO)." />
        <meta property="og:url" content="https://kre8.ng/#/founders" />
        <meta name="twitter:title" content="Founders - Meet the team behind KRE8" />
        <meta name="twitter:description" content="Meet the founding team behind KRE8 - Richard Adeniji (CEO & CTO), Tobore Ebiai (COO), and Chukwuemeka Okoroukwu Peter (CMO)." />
      </Helmet>
      <Navbar />
      <main className="founders-main">
        <div className="founders-container">
          {/* Header Section */}
          <section className="founders-header">
            <div className="founders-header-content">
              <div className="hero-badge">
                <LuSparkles />
                <span>The People Behind KRE8</span>
              </div>
              <h1 className="hero-title">
                Built from the ground up<br/>
                <span className="highlight">by creators, for creators.</span>
              </h1>
              <p className="hero-description">
                KRE8 was born from a shared belief, that talent deserves a world-class platform to grow, connect, and thrive. Meet the founding team that made it real.
              </p>
            </div>
          </section>

          {/* Founders Grid */}
          <section className="founders-grid">
              {founders.map((founder) => (
                <div key={founder.id} className="founder-card">
                  <div className="founder-info">
                    <h3 className="founder-name">{founder.name}</h3>
                    <p className="founder-role">{founder.role}</p>
                    <p className="founder-bio">{founder.bio}</p>
                  </div>
                </div>
              ))}
          </section>

          {/* Values Section */}
          <section className="founders-values">
            <div className="values-header">
              <h2 className="values-title">Our Shared Values</h2>
              <p className="values-subtitle">
                Principles that guide every decision we make at KRE8
              </p>
            </div>
            <div className="values-grid">
              <div className="value-card">
                <div className="value-icon">
                  <LuUsers />
                </div>
                <h3>Community</h3>
                <p>We build for the people who use our platform, their success is our success.</p>
              </div>
              <div className="value-card">
                <div className="value-icon">
                  <LuGlobe />
                </div>
                <h3>Value</h3>
                <p>We believe it's time to attach proper value to talent.</p>
              </div>
              <div className="value-card">
                <div className="value-icon">
                  <LuHeart />
                </div>
                <h3>Transparency</h3>
                <p>We build trust through open, honest, and straightforward interactions.</p>
              </div>
            </div>
          </section>

        </div>
      </main>
    </div>
  );
};

export default Founders;
