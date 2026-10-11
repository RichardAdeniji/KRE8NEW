import React from 'react';
import Navbar from '../components/Navbar';
import Homepage from '../components/Homepage';
import SkillsMarquee from '../components/SkillsMarquee';
import HomepageHowItWorks from '../components/HomepageHowItWorks';
import HomepageFeatures from '../components/HomepageFeatures';
// import Testimonials from '../components/Testimonials';
import FinalCTA from '../components/FinalCTA';
import './Landing.css';

const Landing = () => {
  return (
    <div>
      <Navbar />
      <div className="landing-desktop">
        <Homepage />
        <SkillsMarquee />
        <HomepageHowItWorks />
        <HomepageFeatures />
        {/* <Testimonials /> */}
        <FinalCTA />
      </div>
    </div>
  );
};

export default Landing;
