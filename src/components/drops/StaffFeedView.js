import React from 'react';
import { Link } from 'react-router-dom';
import { LuChevronDown } from 'react-icons/lu';
import { FaHome, FaBook, FaCog } from 'react-icons/fa';
import { FEED_TABS } from '../../utils/feedClassify';
import { initials, isFreeDrop, FeedMediaCard } from './HomeFeedMedia';

const StaffFeedView = ({
  user,
  isAdmin,
  tab,
  setTab,
  visible,
  drops,
  initialLoad,
  error,
  loading,
  feedRef,
  sentinelRef,
  settingsOpen,
  setSettingsOpen,
  go,
  navigate,
  logout,
}) => {
  const [accountOpen, setAccountOpen] = React.useState(false);
  const accountRef = React.useRef(null);

  React.useEffect(() => {
    const handleClickOutside = (e) => {
      if (accountRef.current && !accountRef.current.contains(e.target)) {
        setAccountOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const accountMenu = (
    <div className="tt-account" ref={accountRef}>
      <button
        type="button"
        className="tt-account-trigger"
        onClick={() => setAccountOpen((o) => !o)}
        aria-expanded={accountOpen}
        aria-haspopup="true"
      >
        {user?.profilePicture ? (
          <img src={user.profilePicture} alt="" className="tt-account-avatar" />
        ) : (
          <span className="tt-account-avatar tt-account-avatar--fallback">
            {initials(user?.fullName)}
          </span>
        )}
        <LuChevronDown className={`tt-account-chevron ${accountOpen ? 'open' : ''}`} aria-hidden />
      </button>
      {accountOpen && (
        <div className="tt-account-dropdown" role="menu">
          <button type="button" className="tt-account-item" role="menuitem" onClick={() => go('/home')}>
            Home
          </button>
          <button type="button" className="tt-account-item" role="menuitem" onClick={() => go('/profile')}>
            Profile
          </button>
          <button type="button" className="tt-account-item" role="menuitem" onClick={() => go('/library')}>
            Library
          </button>
          <button type="button" className="tt-account-item" role="menuitem" onClick={() => go('/my-drops')}>
            My Drops
          </button>
          <button type="button" className="tt-account-item" role="menuitem" onClick={() => go('/wallet')}>
            Wallet
          </button>
          {isAdmin && (
            <button
              type="button"
              className="tt-account-item tt-account-item--admin"
              role="menuitem"
              onClick={() => go('/admin/dashboard')}
            >
              Admin dashboard
            </button>
          )}
          <button
            type="button"
            className="tt-account-item tt-account-item--muted"
            role="menuitem"
            onClick={() => {
              setAccountOpen(false);
              logout();
              navigate('/');
            }}
          >
            Log out
          </button>
        </div>
      )}
    </div>
  );

  return (
    <div className="tt-shell">
      <div className="tt-topbar">
        <nav className="tt-tabs" aria-label="Home sections">
          {FEED_TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              className={`tt-tab ${tab === t.id ? 'tt-tab--active' : ''}`}
              aria-current={tab === t.id ? 'page' : undefined}
              onClick={() => {
                setTab(t.id);
                if (feedRef.current) feedRef.current.scrollTop = 0;
              }}
            >
              {t.label}
            </button>
          ))}
        </nav>
        {accountMenu}
      </div>

      <div className="tt-feed" ref={feedRef}>
        {initialLoad && <div className="tt-empty">Loading feed…</div>}

        {!initialLoad && error && drops.length === 0 && (
          <div className="tt-empty">
            <p style={{ color: '#f87171' }}>{error}</p>
          </div>
        )}

        {!initialLoad && !error && drops.length === 0 && (
          <div className="tt-empty">
            <p>No Drops yet.</p>
            <Link to="/drops/create" className="tt-btn tt-btn--primary">
              Create the first one
            </Link>
          </div>
        )}

        {!initialLoad && drops.length > 0 && visible.length === 0 && (
          <div className="tt-empty">
            <p>
              {tab === 'content'
                ? 'No content Drops yet.'
                : tab === 'resources'
                  ? 'No resource Drops yet.'
                  : 'Nothing to show here yet.'}
            </p>
            <button type="button" className="tt-btn" onClick={() => setTab('for-you')}>
              Back to For you
            </button>
          </div>
        )}

        {visible.map((drop) => {
          const href = `/drops/${drop.slug || drop.id}`;
          const creator = drop.creator || {};
          const profileTo = creator.username
            ? `/profile/${creator.username}`
            : creator.id
              ? `/profile/${creator.id}`
              : null;
          const free = isFreeDrop(drop);
          const playFull = free || !!drop.hasAccess;
          const openDrop = free ? undefined : () => navigate(href);

          return (
            <article key={drop.id} className={`tt-post${free ? ' tt-post--free' : ' tt-post--paid'}`}>
              <div className="tt-post-media">
                <FeedMediaCard drop={drop} free={free} playFull={playFull} onOpen={openDrop} />
              </div>

              <div className="tt-post-overlay">
                {profileTo ? (
                  <Link to={profileTo} className="tt-creator">
                    {creator.profilePicture ? (
                      <img src={creator.profilePicture} alt="" className="tt-creator-avatar" />
                    ) : (
                      <span className="tt-creator-avatar tt-creator-avatar--fallback">
                        {initials(creator.fullName)}
                      </span>
                    )}
                    <div className="tt-creator-meta">
                      <span className="tt-creator-name">
                        {creator.username ? `@${creator.username}` : creator.fullName || 'Creator'}
                      </span>
                      <span className="tt-creator-cat">{drop.category}</span>
                    </div>
                  </Link>
                ) : (
                  <div className="tt-creator">
                    <span className="tt-creator-avatar tt-creator-avatar--fallback">?</span>
                    <div className="tt-creator-meta">
                      <span className="tt-creator-name">Creator</span>
                      <span className="tt-creator-cat">{drop.category}</span>
                    </div>
                  </div>
                )}

                <div className="tt-caption">
                  {free ? (
                    <span className="tt-caption-title">{drop.title}</span>
                  ) : (
                    <Link to={href} className="tt-caption-title">
                      {drop.title}
                    </Link>
                  )}
                  {drop.description && (
                    <p className="tt-caption-body">
                      {drop.description.length > 110
                        ? `${drop.description.slice(0, 110).trim()}…`
                        : drop.description}
                    </p>
                  )}
                </div>
              </div>
            </article>
          );
        })}

        <div ref={sentinelRef} className="tt-sentinel" aria-hidden />
        {loading && !initialLoad && <div className="tt-loading-more">Loading more…</div>}
      </div>

      <nav className="tt-bottom-nav" aria-label="Main">
        <button type="button" className="tt-nav-item tt-nav-item--active" aria-current="page">
          <FaHome className="tt-nav-icon" aria-hidden />
          <span className="tt-nav-label">Home</span>
        </button>
        <button type="button" className="tt-nav-item" onClick={() => go('/library')}>
          <FaBook className="tt-nav-icon" aria-hidden />
          <span className="tt-nav-label">Library</span>
        </button>
        <button type="button" className="tt-nav-item" onClick={() => go('/profile')}>
          <span className="tt-nav-avatar" aria-hidden>
            {user?.profilePicture ? (
              <img src={user.profilePicture} alt="" />
            ) : (
              <span className="tt-nav-avatar-fallback">{initials(user?.fullName)}</span>
            )}
          </span>
          <span className="tt-nav-label">Profile</span>
        </button>
        <button
          type="button"
          className={`tt-nav-item${settingsOpen ? ' tt-nav-item--active' : ''}`}
          onClick={() => setSettingsOpen((o) => !o)}
        >
          <FaCog className="tt-nav-icon" aria-hidden />
          <span className="tt-nav-label">Settings</span>
        </button>
      </nav>

      {settingsOpen && (
        <>
          <button
            type="button"
            className="tt-settings-backdrop"
            aria-label="Close settings"
            onClick={() => setSettingsOpen(false)}
          />
          <div className="tt-settings-sheet" role="dialog" aria-label="Settings">
            <div className="tt-settings-head">
              <span>Settings</span>
              <button
                type="button"
                className="tt-settings-close"
                aria-label="Close"
                onClick={() => setSettingsOpen(false)}
              >
                ×
              </button>
            </div>
            <button type="button" className="tt-settings-item" onClick={() => go('/profile')}>
              Edit profile
            </button>
            <button type="button" className="tt-settings-item" onClick={() => go('/wallet')}>
              Wallet
            </button>
            <button type="button" className="tt-settings-item" onClick={() => go('/privacy')}>
              Help
            </button>
            <button
              type="button"
              className="tt-settings-item tt-settings-item--muted"
              onClick={() => {
                setSettingsOpen(false);
                logout();
                navigate('/');
              }}
            >
              Log out
            </button>
          </div>
        </>
      )}
    </div>
  );
};

export default StaffFeedView;
