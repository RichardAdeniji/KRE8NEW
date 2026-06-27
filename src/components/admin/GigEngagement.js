import React from 'react';
import { LuEye, LuTrendingUp } from 'react-icons/lu';

const GigEngagement = ({ topClickedGigs = [] }) => {
  const gigs = topClickedGigs;

  if (gigs.length === 0) {
    return (
      <div className="chart-card">
        <div className="chart-header">
          <h3>Gig Engagement</h3>
          <p>Track which gigs get clicked and when</p>
        </div>
        <div className="empty-state">
          <div className="empty-icon">
            <LuTrendingUp />
          </div>
          <h4>Top Clicked Gigs</h4>
          <p>Most viewed gigs by click count</p>
          <p className="empty-message">No clicks recorded yet</p>
        </div>
      </div>
    );
  }

  return (
    <div className="chart-card">
      <div className="chart-header">
        <h3>Gig Engagement</h3>
        <p>Track which gigs get clicked and when</p>
      </div>
      <div className="gig-engagement-content">
        <h4>Top Clicked Gigs</h4>
        <p>Most viewed gigs by click count</p>
        <div className="top-gigs-list">
          {gigs.map((gig, index) => (
            <div key={gig.id} className="top-gig-item">
              <div className="gig-rank">{index + 1}</div>
              <div className="gig-info">
                <div className="gig-title">{gig.title}</div>
                <div className="gig-company">{gig.companyName}</div>
              </div>
              <div className="gig-clicks">
                <LuEye />
                <span>{gig.clickCount}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default GigEngagement;
