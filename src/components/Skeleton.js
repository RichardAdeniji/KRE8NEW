import React from 'react';
import './Skeleton.css';

const Skeleton = ({ type = 'text', width = '100%', height = '20px', className = '' }) => {
  let classes = `skeleton ${className}`;
  if (type === 'avatar') classes += ' skeleton-avatar';
  if (type === 'title') classes += ' skeleton-title';
  if (type === 'text') classes += ' skeleton-text';
  if (type === 'card') classes += ' skeleton-card';
  if (type === 'button') classes += ' skeleton-button';

  return (
    <div 
      className={classes} 
      style={{ width: width, height: height }}
    />
  );
};

export const GigCardSkeleton = () => {
  return (
    <div className="gig-card gig-card-skeleton">
      <div className="gig-card-content">
        {/* Title */}
        <Skeleton type="title" height="28px" width="85%" style={{ marginBottom: '0.5rem' }} />
        {/* Author */}
        <Skeleton type="text" height="14px" width="40%" style={{ marginBottom: '0.25rem' }} />
        <Skeleton type="text" height="14px" width="50%" style={{ marginBottom: '0.5rem' }} />
        {/* Description */}
        <Skeleton type="text" height="14px" width="100%" style={{ marginBottom: '0.25rem' }} />
        <Skeleton type="text" height="14px" width="95%" style={{ marginBottom: '0.25rem' }} />
        <Skeleton type="text" height="14px" width="75%" style={{ marginBottom: '1rem' }} />
        {/* Tags */}
        <div className="gig-tags" style={{ marginBottom: '1rem' }}>
          <Skeleton type="text" height="24px" width="65px" style={{ borderRadius: 'var(--radius-md)' }} />
          <Skeleton type="text" height="24px" width="55px" style={{ borderRadius: 'var(--radius-md)' }} />
          <Skeleton type="text" height="24px" width="70px" style={{ borderRadius: 'var(--radius-md)' }} />
        </div>
        {/* Price Row */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem' }}>
          <Skeleton type="text" height="18px" width="16px" />
          <Skeleton type="text" height="18px" width="70px" />
        </div>
        {/* Location */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem' }}>
          <Skeleton type="text" height="16px" width="16px" />
          <Skeleton type="text" height="14px" width="45%" />
        </div>
        {/* Apply Button */}
        <Skeleton type="button" height="44px" width="100%" />
      </div>
    </div>
  );
};

export const ProfileSkeleton = () => {
  return (
    <div className="profile-page-light">
      <div style={{ padding: '2rem' }}>
        <Skeleton type="title" height="40px" width="40%" />
        <Skeleton type="text" height="16px" width="50%" style={{ marginTop: '0.5rem' }} />
        <div className="profile-stats-skeleton" style={{ marginTop: '2rem', display: 'flex', gap: '1rem' }}>
          <Skeleton type="card" height="100px" width="100%" />
          <Skeleton type="card" height="100px" width="100%" />
        </div>
      </div>
    </div>
  );
};

export const GigDetailsSkeleton = () => {
  return (
    <div className="gig-details-container gig-details-skeleton" style={{ minHeight: '100vh', backgroundColor: 'var(--background-main)' }}>
      <div className="gig-details-page" style={{ maxWidth: '1200px', margin: '0 auto', padding: '2rem' }}>
        {/* Header */}
        <div className="gig-header" style={{ marginBottom: '2rem' }}>
          <Skeleton type="title" height="40px" width="65%" />
          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginTop: '1rem' }}>
            <Skeleton type="avatar" height="48px" width="48px" />
            <div>
              <Skeleton type="text" height="18px" width="180px" />
              <Skeleton type="text" height="14px" width="100px" style={{ marginTop: '0.25rem' }} />
            </div>
          </div>
        </div>
        
        {/* Content Grid */}
        <div className="gig-content" style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '2rem' }}>
          {/* Main Content */}
          <div className="gig-main">
            <Skeleton type="card" height="300px" width="100%" style={{ marginBottom: '1.5rem', borderRadius: 'var(--radius-xl)' }} />
            
            <div style={{ marginBottom: '1.5rem' }}>
              <Skeleton type="title" height="28px" width="40%" style={{ marginBottom: '1rem' }} />
              <Skeleton type="text" height="16px" width="100%" style={{ marginBottom: '0.5rem' }} />
              <Skeleton type="text" height="16px" width="100%" style={{ marginBottom: '0.5rem' }} />
              <Skeleton type="text" height="16px" width="95%" style={{ marginBottom: '0.5rem' }} />
              <Skeleton type="text" height="16px" width="90%" style={{ marginBottom: '0.5rem' }} />
              <Skeleton type="text" height="16px" width="80%" style={{ marginBottom: '1.5rem' }} />
            </div>
            
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', marginBottom: '1.5rem' }}>
              <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
                <Skeleton type="text" height="16px" width="80px" />
                <Skeleton type="text" height="16px" width="150px" />
              </div>
              <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
                <Skeleton type="text" height="16px" width="100px" />
                <Skeleton type="text" height="16px" width="120px" />
              </div>
              <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
                <Skeleton type="text" height="16px" width="95px" />
                <Skeleton type="text" height="16px" width="140px" />
              </div>
            </div>
          </div>
          
          {/* Sidebar */}
          <div className="gig-sidebar">
            <div className="pricing-card" style={{ backgroundColor: 'var(--color-white)', borderRadius: 'var(--radius-xl)', padding: '1.5rem', border: '1px solid var(--color-gray-200)', boxShadow: 'var(--shadow-sm)' }}>
              <Skeleton type="text" height="20px" width="100px" style={{ marginBottom: '0.75rem' }} />
              <Skeleton type="title" height="36px" width="40%" style={{ marginBottom: '0.5rem' }} />
              <Skeleton type="text" height="16px" width="140px" style={{ marginBottom: '1.5rem' }} />
              <Skeleton type="button" height="48px" width="100%" style={{ borderRadius: 'var(--radius-lg)' }} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export const CreatorCardSkeleton = () => {
  return (
    <div className="creator-card creator-card-skeleton">
      <div className="creator-card-header">
        <Skeleton type="avatar" height="64px" width="64px" className="creator-avatar" />
        <div className="creator-info">
          <Skeleton type="title" height="24px" width="75%" style={{ marginBottom: '0.25rem' }} />
          <Skeleton type="text" height="14px" width="90%" />
          <Skeleton type="text" height="14px" width="70%" style={{ marginTop: '0.25rem' }} />
        </div>
      </div>

      <div className="creator-skills">
        <Skeleton type="text" height="24px" width="70px" style={{ borderRadius: '10px' }} />
        <Skeleton type="text" height="24px" width="60px" style={{ borderRadius: '10px' }} />
        <Skeleton type="text" height="24px" width="80px" style={{ borderRadius: '10px' }} />
        <Skeleton type="text" height="24px" width="55px" style={{ borderRadius: '10px' }} />
      </div>

      <div className="creator-location">
        <Skeleton type="text" height="14px" width="14px" />
        <Skeleton type="text" height="14px" width="45%" />
      </div>

      <Skeleton type="button" height="44px" width="100%" className="view-profile-btn" style={{ borderRadius: '10px' }} />
    </div>
  );
};

export const AdminStatsSkeleton = () => {
  return (
    <div className="stats-grid">
      {[...Array(4)].map((_, i) => (
        <div key={i} className="stat-card stat-card-skeleton">
          <div className="stat-icon-wrapper skeleton skeleton-card" style={{ width: '40px', height: '40px', marginBottom: '0.5rem' }} />
          <Skeleton type="title" height="28px" width="60%" style={{ marginBottom: '0.25rem' }} />
          <Skeleton type="text" height="14px" width="40%" />
        </div>
      ))}
    </div>
  );
};

export const AdminTableSkeleton = ({ rows = 5 }) => {
  return (
    <div className="data-table-container data-table-skeleton">
      <div className="table-controls skeleton">
        <div className="search-bar skeleton skeleton-card" style={{ height: '40px', width: '300px', borderRadius: '8px' }} />
        <div className="filter-options">
          <Skeleton type="text" height="14px" width="80px" />
          <Skeleton type="card" height="40px" width="150px" style={{ borderRadius: '8px' }} />
        </div>
      </div>
      <div className="admin-table-scroll">
        <table className="admin-table">
          <thead>
            <tr>
              {[...Array(6)].map((_, i) => (
                <th key={i}>
                  <Skeleton type="text" height="14px" width="60%" />
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {[...Array(rows)].map((_, rowIndex) => (
              <tr key={rowIndex}>
                {[...Array(6)].map((_, colIndex) => (
                  <td key={colIndex}>
                    <Skeleton type="text" height="16px" width="70%" />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export const AdminDashboardSkeleton = () => {
  return (
    <div className="admin-dashboard-layout">
      {/* Top Navigation Bar */}
      <nav className="admin-top-nav admin-nav-skeleton">
        <div className="admin-nav-brand">
          <div className="admin-brand-mark skeleton skeleton-card" style={{ width: '40px', height: '40px', borderRadius: '8px' }} />
          <div className="admin-nav-brand-text">
            <Skeleton type="title" height="24px" width="80px" />
            <Skeleton type="text" height="16px" width="50px" style={{ marginTop: '0.25rem' }} />
          </div>
        </div>
        <div className="admin-nav-actions">
          <div className="skeleton skeleton-card" style={{ width: '44px', height: '44px', borderRadius: '8px' }} />
        </div>
      </nav>

      {/* Main Content */}
      <main className="admin-main-content">
        <div className="admin-header">
          <Skeleton type="title" height="36px" width="50%" />
          <Skeleton type="text" height="18px" width="60%" style={{ marginTop: '0.5rem' }} />
        </div>

        <AdminStatsSkeleton />
        <div style={{ marginTop: '2.5rem' }}>
          <Skeleton type="title" height="28px" width="40%" style={{ marginBottom: '1.5rem' }} />
          <AdminTableSkeleton rows={6} />
        </div>
      </main>
    </div>
  );
};

export default Skeleton;
