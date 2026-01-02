import React from 'react';
import Navbar from '../components/Navbar';
import Hero from '../components/Hero';
import MobileLanding from '../components/MobileLanding';
import { VideoProvider } from '../components/VideoSync';
import './Landing.css';

const Landing = () => {
  return (
    <VideoProvider>
      <div>
        <Navbar />
        <div className="landing-mobile">
          <MobileLanding />
        </div>
        <div className="landing-desktop">
          <Hero />
        </div>
      </div>
    </VideoProvider>
  );
};

export default Landing;
