import React from 'react';
import './SkillsMarquee.css';

const SkillsMarquee = () => {
  const skills = [
    'Graphic Design', 'UI/UX Design', 'Web Development', 'Video Editing',
    'Photography', 'Copywriting', 'Illustration', 'Animation',
    'Brand Strategy', 'Social Media', 'SEO', 'Content Writing'
  ];

  return (
    <section className="skills-marquee">
      <div className="homepage-container">
        <div className="marquee-track">
          {[...skills, ...skills].map((skill, index) => (
            <span key={index} className="marquee-item">
              {skill}
              <svg className="sparkle-icon" width="12" height="12" viewBox="0 0 24 24" fill="currentColor">
                <path d="M12 2L15.09 8.26L22 9L17 14.14L18.18 21.02L12 17.77L5.82 21.02L7 14.14L2 9L8.91 8.26L12 2Z"/>
              </svg>
            </span>
          ))}
        </div>
      </div>
    </section>
  );
};

export default SkillsMarquee;
