import React from 'react';
import { LuEye, LuTrendingUp } from 'react-icons/lu';

const GigEngagement = ({ topClickedGigs = [] }) => {
  const gigs = (Array.isArray(topClickedGigs) ? topClickedGigs : [])
    .filter((g) => g && (Number(g.clickCount) || 0) > 0)
    .slice(0, 5);

  if (gigs.length === 0) {
    return (
      <div className="chart-card">
        <div className="chart-header">
          <h3>Gig Engagement</h3>
          <p>Top gigs by click count for the selected period</p>
        </div>
        <div className="empty-state">
          <div className="empty-icon">
            <LuTrendingUp />
          </div>
          <h4>No clicks yet</h4>
          <p>When users open gigs, the most viewed ones will appear here.</p>
        </div>
      </div>
    );
  }

  const maxClicks = Math.max(...gigs.map((g) => Number(g.clickCount) || 0), 1);

  return (
    <div className="chart-card">
      <div className="chart-header">
        <h3>Gig Engagement</h3>
        <p>Top gigs by click count for the selected period</p>
      </div>
      <div className="gig-engagement-content">
        <div className="top-gigs-list">
          {gigs.map((gig, index) => {
            const clicks = Number(gig.clickCount) || 0;
            const pct = Math.round((clicks / maxClicks) * 100);
            return (
              <div key={gig.id || index} className="top-gig-item">
                <div className="gig-rank">{index + 1}</div>
                <div className="gig-info">
                  <div className="gig-title" title={gig.title}>
                    {gig.title || 'Untitled gig'}
                  </div>
                  <div className="gig-company">{gig.companyName || 'Unknown'}</div>
                  <div className="gig-click-bar" aria-hidden="true">
                    <div className="gig-click-bar-fill" style={{ width: `${pct}%` }} />
                  </div>
                </div>
                <div className="gig-clicks" title={`${clicks} clicks`}>
                  <LuEye />
                  <span>{clicks.toLocaleString()}</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default GigEngagement;
