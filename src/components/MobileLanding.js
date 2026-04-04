import React from 'react';
import { useNavigate } from 'react-router-dom';
import Hero from './Hero';
import './MobileLanding.css';

const MobileLanding = () => {
  // We can just reuse Hero for now as it is responsive, 
  // or provide a slightly more compact version if needed.
  // For this redesign, Hero handles mobile well.
  return <Hero />;
};

export default MobileLanding;
