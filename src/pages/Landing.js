import React from 'react';
import { Helmet } from 'react-helmet-async';
import Homepage from '../components/Homepage';
import SkillsMarquee from '../components/SkillsMarquee';
import HomepageHowItWorks from '../components/HomepageHowItWorks';
import HomepageFeatures from '../components/HomepageFeatures';
// import Testimonials from '../components/Testimonials';
import FinalCTA from '../components/FinalCTA';
import { DEFAULT_TITLE, DEFAULT_DESCRIPTION, SITE_URL, DEFAULT_OG_IMAGE } from '../seo/siteSeo';
import './Landing.css';

const Landing = () => {
  return (
    <div>
      <Helmet>
        <title>{DEFAULT_TITLE}</title>
        <meta name="description" content={DEFAULT_DESCRIPTION} />
        <link rel="canonical" href={`${SITE_URL}/`} />
        <meta property="og:title" content={DEFAULT_TITLE} />
        <meta property="og:description" content={DEFAULT_DESCRIPTION} />
        <meta property="og:url" content={`${SITE_URL}/`} />
        <meta property="og:image" content={DEFAULT_OG_IMAGE} />
        <meta name="twitter:title" content={DEFAULT_TITLE} />
        <meta name="twitter:description" content={DEFAULT_DESCRIPTION} />
        <meta name="twitter:image" content={DEFAULT_OG_IMAGE} />
      </Helmet>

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
