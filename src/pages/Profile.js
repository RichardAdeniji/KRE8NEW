import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import Navbar from '../components/Navbar';
import { useUser } from '../context/UserContext';
import MyDrops from '../components/MyDrops';
import ProfileLibraryPanel from '../components/ProfileLibraryPanel';
import { isStaff } from '../utils/staff';
import './ProfileNew.css';
import '../components/Portfolio.css';
import './drops/drops-shared.css';

/**
 * Temporary slim Profile while full Profile.js is restored.
 * Tabs: Portfolio (placeholder) | Library | Drops (staff).
 */
const Profile = () => {
  const navigate = useNavigate();
  const { username } = useParams();
  const { user, isAuthenticated, loading } = useUser();
  const [tab, setTab] = useState('portfolio');

  useEffect(() => {
    if (loading) return;
    if (!isAuthenticated && !username) navigate('/login');
  }, [loading, isAuthenticated, username, navigate]);

  if (loading) {
    return (
      <div className="profile-page">
        <Navbar />
        <div style={{ padding: 24 }}>Loading…</div>
      </div>
    );
  }

  const isOwn = isAuthenticated && (!username || username === user?.username);
  const staff = isStaff(user);

  return (
    <div className="profile-page">
      <Navbar />
      <div className="profile-container" style={{ maxWidth: 720, margin: '0 auto', padding: '24px 16px' }}>
        <h1 style={{ fontFamily: "'Bricolage Grotesque', sans-serif", fontWeight: 800 }}>
          {user?.fullName || username || 'Profile'}
        </h1>
        {user?.username && (
          <p style={{ color: '#6B6A66' }}>@{user.username}</p>
        )}

        <div className="content-card profile-content-card" style={{ marginTop: 20, padding: 16, background: '#fff', borderRadius: 16, border: '1px solid #E2DDD3' }}>
          <div className="profile-content-tabs" role="tablist" style={{ display: 'flex', gap: 6, marginBottom: 12, flexWrap: 'wrap' }}>
            <button
              type="button"
              className={`profile-content-tab ${tab === 'portfolio' ? 'is-active' : ''}`}
              onClick={() => setTab('portfolio')}
            >
              Portfolio
            </button>
            {isOwn && (
              <button
                type="button"
                className={`profile-content-tab ${tab === 'library' ? 'is-active' : ''}`}
                onClick={() => setTab('library')}
              >
                Library
              </button>
            )}
            {isOwn && staff && (
              <button
                type="button"
                className={`profile-content-tab ${tab === 'drops' ? 'is-active' : ''}`}
                onClick={() => setTab('drops')}
              >
                Drops
              </button>
            )}
          </div>

          {tab === 'portfolio' && (
            <div>
              <h3 className="content-card-title">Portfolio/CV</h3>
              <p style={{ color: '#6B6A66', fontSize: 14 }}>
                Full profile layout is being restored. Use Edit Profile for portfolio links.
                Library and Drops tabs work below.
              </p>
              {isOwn && (
                <Link to="/profile" style={{ color: '#24844F', fontWeight: 700 }}>
                  Refresh after next deploy
                </Link>
              )}
            </div>
          )}

          {tab === 'library' && isOwn && (
            <div className="profile-tab-panel">
              <h3 className="content-card-title">Library</h3>
              <p className="profile-tab-lead">Purchases stream on KRE8. Video and audio are not downloadable.</p>
              <ProfileLibraryPanel />
            </div>
          )}

          {tab === 'drops' && isOwn && staff && (
            <div className="profile-tab-panel profile-tab-panel--drops">
              <MyDrops />
            </div>
          )}
        </div>

        <p style={{ marginTop: 16, fontSize: 13, color: '#8A8A8A' }}>
          If the full profile layout is missing, restore with:{' '}
          <code>git checkout b810faa10c5ff978d7df7692a7cb279ae965e787 -- src/pages/Profile.js</code>
        </p>
      </div>
    </div>
  );
};

export default Profile;
