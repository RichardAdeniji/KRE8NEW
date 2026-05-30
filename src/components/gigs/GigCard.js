import React from 'react';
import { FaMapMarkerAlt } from 'react-icons/fa';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import { useUser } from '../../context/UserContext';

const GigCard = ({
  id,
  title,
  client,
  companyName,
  description,
  category,
  price,
  priceRange,
  negotiable,
  location,
  skills = [],
  modeOfApplication,
  onClick,
  onApply
}) => {
  const { user } = useUser();
  const navigate = useNavigate();

  const handleApply = (e) => {
    e.stopPropagation();
    if (!user) {
      toast.info('Please log in to apply for jobs');
      navigate('/login', { state: { from: `/gig/${id}?apply=1` } });
      return;
    }
    onApply?.(id);
  };
  const displayTitle = typeof title === 'string' && title.length > 60
    ? `${title.slice(0, 60)}…`
    : title;

  const displayDescription = typeof description === 'string'
    ? (description.length > 120 ? `${description.slice(0, 120)}…` : description)
    : '';

  // Parse skills from string or array
  const skillsList = Array.isArray(skills) ? skills : 
    (typeof skills === 'string' ? skills.split(',').map(s => s.trim()).filter(s => s) : []);

  // Format price display
  const formatPrice = () => {
    if (negotiable) return 'Negotiable';
    if (priceRange) return priceRange;
    if (price) {
      const numPrice = parseFloat(price);
      return numPrice >= 1000 ? `₦${numPrice.toLocaleString()}` : `₦${numPrice.toLocaleString()}`;
    }
    return 'Contact for Price';
  };

  return (
    <div
      className="gig-card"
      onClick={onClick}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => (e.key === 'Enter' ? onClick?.() : null)}
    >
      <div className="gig-card-content">
        {/* Title */}
        <h2 className="gig-card-title" title={title}>{displayTitle}</h2>

        {/* Author */}
        <p className="gig-client-name">by {client}</p>
        {companyName && (
          <p className="gig-company-name">{companyName}</p>
        )}

        {/* Description */}
        {displayDescription && (
          <p className="gig-description">{displayDescription}</p>
        )}

        {/* Mode of Application */}
        {modeOfApplication && (
          <p className="gig-mode-apply">
            <strong>How to apply:</strong> {modeOfApplication}
          </p>
        )}

        {/* Skills Tags */}
        <div className="gig-tags">
          {category && (
            <span className="gig-tag category-tag">{category}</span>
          )}
          {skillsList.slice(0, 4).map((skill, idx) => (
            <span key={idx} className="gig-tag skill-tag">{skill}</span>
          ))}
          {skillsList.length > 4 && (
            <span className="gig-tag more-tag">+{skillsList.length - 4} more</span>
          )}
        </div>

        {/* Price Row */}
        <div className="gig-price-date">
          <div className="gig-price-info">
            <span className="price-symbol">₦</span>
            <span className="price-amount">{formatPrice()}</span>
          </div>
        </div>

        {/* Location */}
        <div className="gig-meta-row">
          {location && (
            <div className="gig-location">
              <FaMapMarkerAlt className="location-icon" />
              <span className="location-text">{location}</span>
            </div>
          )}
        </div>

        {/* Action Buttons */}
        <div className="gig-actions">
          <button className="gig-apply-btn" onClick={handleApply} disabled>
            Apply for Job
          </button>
        </div>
      </div>
    </div>
  );
};

export default GigCard;


