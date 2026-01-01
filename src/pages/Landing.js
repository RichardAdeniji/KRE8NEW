import React from 'react';
import Navbar from '../components/Navbar';
import Hero from '../components/Hero';
import MobileLanding from '../components/MobileLanding';
import './Landing.css';

const Landing = () => {
  return (
    <div>
      <div className="landing-mobile">
        <MobileLanding />
      </div>
      <div className="landing-desktop">
        <Navbar />
        <Hero />
      </div>
    </div>
  );
};

export default Landing;
