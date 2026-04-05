import React from 'react';
import Navbar from '../components/Navbar';
import Hero from '../components/Hero';
import Features from '../components/Features';
import Testimonials from '../components/Testimonials';
import CTA from '../components/CTA';
import MobileLanding from '../components/MobileLanding';
import './Landing.css';

const Landing = () => {
  return (
    <div>
      <Navbar />
      <div className="landing-mobile">
        <MobileLanding />
      </div>
      <div className="landing-desktop">
        <Hero />
        <Features />
        <Testimonials />
        <CTA />
      </div>
    </div>
  );
};

export default Landing;
