import React from 'react';
import { Helmet } from 'react-helmet-async';
import Navbar from '../components/Navbar';
import './Founders.css';
import { LuUsers, LuGlobe, LuHeart, LuSparkles } from 'react-icons/lu';

const founders = [
  {
    id: 1,
    name: 'Richard Adeniji',
    role: 'Founder & CTO',
    bio: 'The technical mind behind KRE8. Richard drives the company\'s product vision, technology, and innovation, turning ambitious ideas into the systems and experiences that power KRE8.',
    image: null,
    social: {
      linkedin: '#',
      twitter: '#'
    }
  },
  {
    id: 2,
    name: 'Tobore Ebiai',
    role: 'Co-Founder & CEO',
    bio: 'Tobore leads KRE8\'s vision and growth, driving strategy, partnerships, and execution as the company builds the future of work and opportunities for talent.',
    image: null,
    social: {
      linkedin: '#',
      twitter: '#'
    }
  },
  {
    id: 3,
    name: 'Okoroukwu Peter',
    role: 'Chief Marketing Officer',
    bio: 'Peter shapes how KRE8 is seen, heard, and remembered. He drives marketing, campaigns, brand growth, and community engagement, connecting KRE8 with the people it was built for.',
    image: null,
    social: {
      linkedin: '#',
      twitter: '#'
    }
  },
  {
    id: 4,
    name: 'David Umoren',
    role: 'COO',
    bio: 'David keeps the machine moving. He oversees KRE8\'s operations, processes, and execution, making sure ideas become systems that work efficiently and scale effectively.',
    image: null,
    social: {
      linkedin: '#',
      twitter: '#'
    }
  },
  {
    id: 5,
    name: 'Emerorota Eseoghene Gift',
    role: 'Public Relations',
    bio: 'Ese manages KRE8\'s voice and public presence, building relationships, shaping communications, and helping tell the KRE8 story to the world.',
    image: null,
    social: {
      linkedin: '#',
      twitter: '#'
    }
  }
];

const MeetTheTeam = () => {
  return (
    <div className="founders-page">
      <Helmet>
        <title>Meet the Team - KRE8</title>
        <meta name="description" content="Meet the team behind KRE8 - Richard Adeniji (Founder & CTO), Tobore Ebiai (Co-Founder & CEO), Okoroukwu Peter (Chief Marketing Officer), David Umoren (COO), and Ese (Public Relations)." />
        <meta property="og:title" content="Meet the Team - KRE8" />
        <meta property="og:description" content="Meet the team behind KRE8 - Richard Adeniji (Founder & CTO), Tobore Ebiai (Co-Founder & CEO), Okoroukwu Peter (Chief Marketing Officer), David Umoren (COO), and Ese (Public Relations)." />
        <meta property="og:url" content="https://kre8.ng/founders" />
        <meta name="twitter:title" content="Meet the Team - KRE8" />
        <meta name="twitter:description" content="Meet the team behind KRE8 - Richard Adeniji (Founder & CTO), Tobore Ebiai (Co-Founder & CEO), Okoroukwu Peter (Chief Marketing Officer), David Umoren (COO), and Ese (Public Relations)." />
      </Helmet>
      <Navbar />
      <main className="founders-main">
        <div className="founders-container">
          {/* Header Section */}
          <section className="founders-header">
            <div className="founders-header-content">
              <div className="hero-badge">
                <LuSparkles />
                <span>Meet the Team</span>
              </div>
              <h1 className="hero-title">
                Built from the ground up<br/>
                <span className="highlight">by creators, for creators.</span>
              </h1>
              <p className="hero-description">
                KRE8 was born from a shared belief, that talent deserves a world-class platform to grow, connect, and thrive. Meet the team that made it real.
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

export default MeetTheTeam;
