import React from 'react';
import './Skeleton.css';

/** Base shimmer block. Accepts style so margins/radius work. */
const Skeleton = ({
  type = 'text',
  width = '100%',
  height = '16px',
  className = '',
  style = {},
  rounded
}) => {
  const classes = [
    'skeleton',
    type === 'avatar' && 'skeleton-avatar',
    type === 'title' && 'skeleton-title',
    type === 'text' && 'skeleton-text',
    type === 'card' && 'skeleton-card',
    type === 'button' && 'skeleton-button',
    type === 'chip' && 'skeleton-chip',
    className
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div
      className={classes}
      style={{
        width,
        height,
        ...(rounded != null ? { borderRadius: rounded } : {}),
        ...style
      }}
      aria-hidden="true"
    />
  );
};

/** Matches `.gig-card` structure in GigsPage.css */
export const GigCardSkeleton = () => (
  <div className="gig-card gig-card-skeleton" aria-busy="true" aria-label="Loading job">
    <div className="gig-card-content">
      <Skeleton type="title" height="26px" width="88%" style={{ marginBottom: '0.5rem' }} />
      <Skeleton type="text" height="14px" width="42%" style={{ marginBottom: '0.35rem' }} />
      <Skeleton type="text" height="14px" width="55%" style={{ marginBottom: '0.85rem' }} />

      <Skeleton type="text" height="13px" width="100%" style={{ marginBottom: '0.3rem' }} />
      <Skeleton type="text" height="13px" width="96%" style={{ marginBottom: '0.3rem' }} />
      <Skeleton type="text" height="13px" width="72%" style={{ marginBottom: '1rem' }} />

      <div className="gig-tags" style={{ marginBottom: '1rem' }}>
        <Skeleton type="chip" height="28px" width="72px" />
        <Skeleton type="chip" height="28px" width="64px" />
        <Skeleton type="chip" height="28px" width="80px" />
        <Skeleton type="chip" height="28px" width="58px" />
      </div>

      <div className="gig-meta-row" style={{ marginBottom: '1rem' }}>
        <Skeleton type="text" height="14px" width="16px" rounded="4px" />
        <Skeleton type="text" height="14px" width="40%" />
      </div>

      <Skeleton type="button" height="44px" width="100%" />
    </div>
  </div>
);

/** Full gigs browse grid while first load runs */
export const GigsGridSkeleton = ({ count = 6 }) => (
  <div className="gigs-grid skeleton-gigs-grid" aria-busy="true" aria-label="Loading jobs">
    {Array.from({ length: count }).map((_, i) => (
      <GigCardSkeleton key={i} />
    ))}
  </div>
);

/** Matches `.creator-card` in BrowseCreatives.css */
export const CreatorCardSkeleton = () => (
  <div className="creator-card creator-card-skeleton" aria-busy="true" aria-label="Loading creator">
    <div className="creator-card-header">
      <Skeleton type="avatar" height="64px" width="64px" className="creator-avatar" />
      <div className="creator-info" style={{ flex: 1, minWidth: 0 }}>
        <Skeleton type="title" height="22px" width="70%" style={{ marginBottom: '0.35rem' }} />
        <Skeleton type="text" height="13px" width="95%" style={{ marginBottom: '0.25rem' }} />
        <Skeleton type="text" height="13px" width="60%" />
      </div>
    </div>

    <div className="creator-skills">
      <Skeleton type="chip" height="28px" width="68px" />
      <Skeleton type="chip" height="28px" width="76px" />
      <Skeleton type="chip" height="28px" width="58px" />
      <Skeleton type="chip" height="28px" width="64px" />
    </div>

    <div className="creator-location">
      <Skeleton type="text" height="14px" width="14px" rounded="4px" />
      <Skeleton type="text" height="14px" width="45%" />
    </div>

    <Skeleton type="button" height="44px" width="100%" rounded="10px" className="view-profile-btn" />
  </div>
);

export const CreatorsGridSkeleton = ({ count = 6 }) => (
  <div className="creators-grid skeleton-creators-grid" aria-busy="true" aria-label="Loading creatives">
    {Array.from({ length: count }).map((_, i) => (
      <CreatorCardSkeleton key={i} />
    ))}
  </div>
);

/**
 * Profile page skeleton — mirrors ProfileNew.css:
 * title bar + 320px sidebar (avatar card, stats, connect) + main content cards
 */
export const ProfileSkeleton = () => (
  <div className="profile-page-light profile-skeleton-page" aria-busy="true" aria-label="Loading profile">
    <div className="profile-main-wrapper">
      <div className="profile-title-bar profile-skeleton-title-bar">
        <div style={{ flex: 1 }}>
          <Skeleton type="title" height="40px" width="280px" style={{ maxWidth: '70%' }} />
          <Skeleton type="text" height="16px" width="220px" style={{ marginTop: '0.5rem', maxWidth: '55%' }} />
        </div>
        <Skeleton type="button" height="44px" width="150px" rounded="8px" />
      </div>

      <div className="profile-two-column profile-skeleton-columns">
        <aside className="profile-sidebar">
          <div className="profile-user-card">
            <Skeleton
              type="avatar"
              height="100px"
              width="100px"
              style={{ margin: '0 auto 1rem' }}
            />
            <Skeleton type="title" height="24px" width="70%" style={{ margin: '0 auto 0.35rem' }} />
            <Skeleton type="text" height="14px" width="45%" style={{ margin: '0 auto 0.75rem' }} />
            <div style={{ display: 'flex', justifyContent: 'center', gap: '0.5rem', marginBottom: '0.75rem' }}>
              <Skeleton type="chip" height="24px" width="80px" />
              <Skeleton type="chip" height="24px" width="70px" />
            </div>
            <Skeleton type="text" height="14px" width="50%" style={{ margin: '0 auto 0.75rem' }} />
            <Skeleton type="chip" height="28px" width="110px" style={{ margin: '0 auto' }} />
          </div>

          <div className="profile-stats-card">
            <Skeleton type="title" height="20px" width="40%" style={{ marginBottom: '1.25rem' }} />
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="stat-row" style={{ borderBottom: i < 4 ? '1px solid var(--color-gray-100, #f3f4f6)' : 'none' }}>
                <Skeleton type="text" height="14px" width="45%" />
                <Skeleton type="text" height="16px" width="28%" />
              </div>
            ))}
          </div>

          <div className="profile-connect-card">
            <Skeleton type="title" height="20px" width="45%" style={{ marginBottom: '1rem' }} />
            {[1, 2, 3].map((i) => (
              <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', padding: '0.65rem 0' }}>
                <Skeleton type="avatar" height="20px" width="20px" />
                <Skeleton type="text" height="14px" width="55%" />
              </div>
            ))}
          </div>
        </aside>

        <div className="profile-main-content">
          <div className="content-card">
            <Skeleton type="title" height="22px" width="30%" style={{ marginBottom: '1.25rem' }} />
            <Skeleton type="text" height="15px" width="100%" style={{ marginBottom: '0.45rem' }} />
            <Skeleton type="text" height="15px" width="98%" style={{ marginBottom: '0.45rem' }} />
            <Skeleton type="text" height="15px" width="92%" style={{ marginBottom: '0.45rem' }} />
            <Skeleton type="text" height="15px" width="75%" />
          </div>

          <div className="content-card">
            <Skeleton type="title" height="22px" width="25%" style={{ marginBottom: '1rem' }} />
            <div className="skills-tags" style={{ display: 'flex', flexWrap: 'wrap', gap: '0.65rem' }}>
              <Skeleton type="chip" height="32px" width="88px" />
              <Skeleton type="chip" height="32px" width="72px" />
              <Skeleton type="chip" height="32px" width="96px" />
              <Skeleton type="chip" height="32px" width="64px" />
              <Skeleton type="chip" height="32px" width="80px" />
            </div>
          </div>

          <div className="content-card">
            <Skeleton type="title" height="22px" width="35%" style={{ marginBottom: '1.25rem' }} />
            <div className="profile-skeleton-portfolio-grid">
              {[1, 2, 3].map((i) => (
                <Skeleton key={i} type="card" height="120px" width="100%" rounded="12px" />
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
);

/** Gig details — main column + sticky-ish pricing sidebar */
export const GigDetailsSkeleton = () => (
  <div className="gig-details-container gig-details-skeleton" aria-busy="true" aria-label="Loading job details">
    <div className="gig-details-page">
      <div className="gig-header" style={{ marginBottom: '1.75rem' }}>
        <Skeleton type="title" height="36px" width="70%" style={{ maxWidth: '520px', marginBottom: '1rem' }} />
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
          <Skeleton type="avatar" height="48px" width="48px" />
          <div style={{ flex: 1 }}>
            <Skeleton type="text" height="16px" width="160px" style={{ marginBottom: '0.3rem' }} />
            <Skeleton type="text" height="13px" width="100px" />
          </div>
        </div>
      </div>

      <div className="gig-content gig-details-skeleton-grid">
        <div className="gig-main">
          <div className="content-card" style={{ marginBottom: '1.25rem' }}>
            <Skeleton type="title" height="22px" width="35%" style={{ marginBottom: '1rem' }} />
            <Skeleton type="text" height="15px" width="100%" style={{ marginBottom: '0.4rem' }} />
            <Skeleton type="text" height="15px" width="100%" style={{ marginBottom: '0.4rem' }} />
            <Skeleton type="text" height="15px" width="97%" style={{ marginBottom: '0.4rem' }} />
            <Skeleton type="text" height="15px" width="94%" style={{ marginBottom: '0.4rem' }} />
            <Skeleton type="text" height="15px" width="80%" style={{ marginBottom: '1.25rem' }} />
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
              <Skeleton type="chip" height="28px" width="70px" />
              <Skeleton type="chip" height="28px" width="84px" />
              <Skeleton type="chip" height="28px" width="62px" />
            </div>
          </div>

          <div className="content-card">
            <Skeleton type="title" height="20px" width="40%" style={{ marginBottom: '1rem' }} />
            {[1, 2, 3].map((i) => (
              <div key={i} style={{ display: 'flex', gap: '0.75rem', marginBottom: '0.75rem', alignItems: 'center' }}>
                <Skeleton type="text" height="14px" width="90px" />
                <Skeleton type="text" height="14px" width="55%" />
              </div>
            ))}
          </div>
        </div>

        <aside className="gig-sidebar">
          <div className="pricing-card gig-details-skeleton-sidebar-card">
            <Skeleton type="text" height="14px" width="70px" style={{ marginBottom: '0.65rem' }} />
            <Skeleton type="title" height="32px" width="55%" style={{ marginBottom: '0.5rem' }} />
            <Skeleton type="text" height="14px" width="80%" style={{ marginBottom: '1.25rem' }} />
            <Skeleton type="button" height="48px" width="100%" rounded="10px" style={{ marginBottom: '0.75rem' }} />
            <Skeleton type="button" height="44px" width="100%" rounded="10px" />
          </div>
        </aside>
      </div>
    </div>
  </div>
);

export const AdminStatsSkeleton = () => (
  <div className="stats-grid">
    {[...Array(4)].map((_, i) => (
      <div key={i} className="stat-card stat-card-skeleton">
        <Skeleton type="card" height="40px" width="40px" rounded="8px" style={{ marginBottom: '0.5rem' }} />
        <Skeleton type="title" height="28px" width="60%" style={{ marginBottom: '0.25rem' }} />
        <Skeleton type="text" height="14px" width="40%" />
      </div>
    ))}
  </div>
);

export const AdminTableSkeleton = ({ rows = 5 }) => (
  <div className="data-table-container data-table-skeleton">
    <div className="table-controls skeleton-table-controls">
      <Skeleton type="card" height="40px" width="300px" rounded="8px" />
      <Skeleton type="card" height="40px" width="150px" rounded="8px" />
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

export const AdminDashboardSkeleton = () => (
  <div className="admin-dashboard-layout">
    <nav className="admin-top-nav admin-nav-skeleton">
      <div className="admin-nav-brand">
        <Skeleton type="card" height="40px" width="40px" rounded="8px" />
        <div className="admin-nav-brand-text">
          <Skeleton type="title" height="24px" width="80px" />
          <Skeleton type="text" height="16px" width="50px" style={{ marginTop: '0.25rem' }} />
        </div>
      </div>
      <div className="admin-nav-actions">
        <Skeleton type="card" height="44px" width="44px" rounded="8px" />
      </div>
    </nav>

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

export default Skeleton;
