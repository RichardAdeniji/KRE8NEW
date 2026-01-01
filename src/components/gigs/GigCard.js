import React from 'react';

const GigCard = ({
  title,
  client,
  description,
  skills = [],
  payRange,
  category,
  location,
  workArrangement,
  negotiable,
  onClick,
  onApply
}) => {
  const displayTitle = typeof title === 'string' && title.length > 20
    ? `${title.slice(0, 20)}…`
    : title;

  const displayDescription = typeof description === 'string'
    ? (description.length > 200 ? `${description.slice(0, 200)}…` : description)
    : '';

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

        <div className="gig-freelancer-info">
          <span className="freelancer-label">by</span>
          <span className="freelancer-name">{client}</span>
        </div>

        {displayDescription && (
          <p className="gig-description-inline">{displayDescription}</p>
        )}

        <div className="gig-skills-row">
          {category && (
            <span className="skill-pill">{category}</span>
          )}
          {skills.map((skill, idx) => (
            <span key={idx} className="skill-pill">{skill}</span>
          ))}
        </div>

        <div className="gig-meta">
          <div className="meta-item">
            <span className="price-amount">{payRange || (negotiable ? 'Negotiable' : '')}</span>
          </div>
          {category && (
            <div className="meta-item">
              <span>{category}</span>
            </div>
          )}
          {location && (
            <div className="meta-item">
              <span>{location}</span>
            </div>
          )}
          {workArrangement && (
            <div className="meta-item">
              <span>{workArrangement}</span>
            </div>
          )}
        </div>

        <button className="apply-btn" onClick={(e) => { e.stopPropagation(); onApply?.(); }}>
          Apply for Gig
        </button>
      </div>
    </div>
  );
};

export default GigCard;


