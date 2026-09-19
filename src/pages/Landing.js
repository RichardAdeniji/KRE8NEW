import React from 'react';
import Navbar from '../components/Navbar';
import Homepage from '../components/Homepage';
import HomepageFeatures from '../components/HomepageFeatures';
import HomepageTestimonials from '../components/HomepageTestimonials';
import './Landing.css';

const Landing = () => {
  return (
    <div>
      <Navbar />
      <div className="landing-desktop">
        <Homepage />
        <HomepageFeatures />
        <HomepageTestimonials />
      </div>
    </div>
  );
};

export default Landing;
