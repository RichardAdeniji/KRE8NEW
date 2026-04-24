import React from 'react';
import ComingSoon from './ComingSoon';

const HireTalent = () => {
  return (
    <ComingSoon
      title="Hire Talent"
      description="We’re building a streamlined way for companies and clients to find and hire top talent on KRE8. It’s not available yet, but it’s on the way."
      secondaryAction={{ label: 'Back to Home', to: '/' }}
      primaryAction={{ label: 'Browse Marketplace', to: '/gigs' }}
    />
  );
};

export default HireTalent;
