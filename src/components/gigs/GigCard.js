import React from 'react';
import { FaCalendarAlt, FaMapMarkerAlt, FaClock, FaDollarSign } from 'react-icons/fa';

const GigCard = ({
  title,
  client,
  description,
  skills = [],
  payRange,
  deadline,
  location,
  daysLeft,
  onClick,
  onApply
}) => {
  const displayTitle = typeof title === 'string' && title.length > 20
    ? `${title.slice(0, 20)}…`
    : title;

  return (
    <div
      className="gig-card"
      onClick={onClick}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => (e.key === 'Enter' ? onClick?.() : null)}
    >
      <div className="gig-card-link">
        <div className="gig-card-header">
          <h3 className="gig-card-title" title={title}>{displayTitle}</h3>
        </div>

        <div className="gig-creator-info">
          <span className="creator-label">by</span>
          <span className="creator-name">{client}</span>
        </div>

        {description && (
          <p className="gig-description-inline">{description}</p>
        )}

        <div className="gig-skills-row">
          {skills.map((skill, idx) => (
            <span key={idx} className="skill-pill">{skill}</span>
          ))}
        </div>

        <div className="gig-meta">
          <div className="meta-item">
            <span className="meta-icon"><FaDollarSign /></span>
            <span className="price-amount">{payRange}</span>
          </div>
          <div className="meta-item">
            <span className="meta-icon"><FaCalendarAlt /></span>
            <span className="deadline-date">{deadline}</span>
          </div>
          <div className="meta-item">
            <span className="meta-icon"><FaMapMarkerAlt /></span>
            <span>{location}</span>
          </div>
          <div className="meta-item">
            <span className="meta-icon"><FaClock /></span>
            <span className="deadline-date">{daysLeft}</span>
          </div>
        </div>

        <button className="apply-btn" onClick={(e) => { e.stopPropagation(); onApply?.(); }}>
          Apply for Gig
        </button>
      </div>
    </div>
  );
};

export default GigCard;


