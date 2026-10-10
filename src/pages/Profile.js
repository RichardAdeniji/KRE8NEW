import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useUser } from '../context/UserContext';
import { buildApiUrl } from '../utils/api';
import './ProfileNew.css';

const Profile = () => {
  const { username } = useParams();
  const { user: currentUser, logout } = useUser();
  const navigate = useNavigate();
  const [profileUser, setProfileUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        setLoading(true);
        const url = username 
          ? buildApiUrl(`/users/username/${username}`)
          : buildApiUrl(`/users/${currentUser?.id}`);
        
        const response = await fetch(url);
        const data = await response.json();

        if (data.success) {
          setProfileUser(data.user);
        } else {
          setError(data.message || 'Failed to load profile');
        }
      } catch (err) {
        console.error('Error fetching profile:', err);
        setError('Failed to load profile');
      } finally {
        setLoading(false);
      }
    };

    fetchProfile();
  }, [username, currentUser]);

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  if (loading) {
    return (
      <div className="profile-page-light">
        <div className="profile-main-wrapper">
          <div className="profile-title-bar">
            <div style={{ flex: 1 }}>
              <div className="skeleton-title"></div>
              <div className="skeleton-text"></div>
            </div>
          </div>
          <div className="profile-two-column">
            <aside className="profile-sidebar">
              <div className="profile-user-card skeleton-card"></div>
            </aside>
            <div className="profile-main-content">
              <div className="content-card skeleton-card"></div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (error || !profileUser) {
    return (
      <div className="profile-page-light">
        <div className="profile-main-wrapper">
          <div className="profile-title-bar">
            <h1>Profile Not Found</h1>
          </div>
          <div className="error-message">
            {error || 'User not found'}
          </div>
        </div>
      </div>
    );
  }

  const isOwnProfile = currentUser?.id === profileUser.id;

  return (
    <div className="profile-page-light">
      <div className="profile-main-wrapper">
        <div className="profile-title-bar">
          <div className="profile-title-section">
            <h1 className="profile-page-title">{profileUser.fullName}</h1>
            <p className="profile-page-subtitle">
              {profileUser.userType === 'freelancer' ? 'Freelancer' : profileUser.userType === 'employer' ? 'Employer' : 'User'}
            </p>
          </div>
          {isOwnProfile && (
            <button className="edit-profile-btn" onClick={() => navigate('/complete-profile/freelancer')}>
              Edit Profile
            </button>
          )}
        </div>

        <div className="profile-two-column">
          <aside className="profile-sidebar">
            {/* Profile User Card */}
            <div className="profile-user-card">
              <img
                src={profileUser.profilePicture 
                  ? (profileUser.profilePicture.startsWith('http') 
                    ? profileUser.profilePicture 
                    : buildApiUrl(profileUser.profilePicture))
                  : `https://ui-avatars.com/api/?name=${encodeURIComponent(profileUser.fullName)}&background=random&size=200`}
                alt={profileUser.fullName}
                className="profile-avatar-large"
              />
              <h2 className="profile-card-name">{profileUser.fullName}</h2>
              <p className="profile-card-headline">{profileUser.bio || 'No bio yet'}</p>
              
              <div className="profile-card-skills">
                {profileUser.primarySkill && (
                  <span className="skill-tag primary">{profileUser.primarySkill}</span>
                )}
                {profileUser.secondarySkill && (
                  <span className="skill-tag secondary">{profileUser.secondarySkill}</span>
                )}
              </div>

              {profileUser.location && (
                <div className="profile-card-location">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path>
                    <circle cx="12" cy="10" r="3"></circle>
                  </svg>
                  {profileUser.location}
                </div>
              )}

              {!isOwnProfile && (
                <button className="connect-btn">Connect</button>
              )}
            </div>

            {/* Bottom Section - Contact, Connect, Logout */}
            <div className="profile-bottom-section">
              {/* Contact Info Card */}
              <div className="profile-card contact-card">
                <h3 className="card-title">Contact Info</h3>
                {profileUser.email && (
                  <div className="contact-item">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"></path>
                      <polyline points="22,6 12,13 2,6"></polyline>
                    </svg>
                    <span>{profileUser.email}</span>
                  </div>
                )}
                {profileUser.phoneNumber && (
                  <div className="contact-item">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"></path>
                    </svg>
                    <span>{profileUser.phoneNumber}</span>
                  </div>
                )}
                {profileUser.companyWebsite && (
                  <div className="contact-item">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <circle cx="12" cy="12" r="10"></circle>
                      <line x1="2" y1="12" x2="22" y2="12"></line>
                      <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"></path>
                    </svg>
                    <a href={profileUser.companyWebsite} target="_blank" rel="noopener noreferrer">
                      {profileUser.companyWebsite}
                    </a>
                  </div>
                )}
              </div>

              {/* Connect Card */}
              <div className="profile-card connect-card">
                <h3 className="card-title">Connect</h3>
                <div className="connect-links">
                  {profileUser.linkedin && (
                    <a href={profileUser.linkedin} target="_blank" rel="noopener noreferrer" className="connect-link">
                      <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
                        <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z"/>
                      </svg>
                      LinkedIn
                    </a>
                  )}
                  {profileUser.twitter && (
                    <a href={profileUser.twitter} target="_blank" rel="noopener noreferrer" className="connect-link">
                      <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
                        <path d="M23.953 4.57a10 10 0 01-2.825.775 4.958 4.958 0 002.163-2.723c-.951.555-2.005.959-3.127 1.184a4.92 4.92 0 00-8.384 4.482C7.69 8.095 4.067 6.13 1.64 3.162a4.822 4.822 0 00-.666 2.475c0 1.71.87 3.213 2.188 4.096a4.904 4.904 0 01-2.228-.616v.06a4.923 4.923 0 003.946 4.827 4.996 4.996 0 01-2.212.085 4.936 4.936 0 004.604 3.417 9.867 9.867 0 01-6.102 2.105c-.39 0-.779-.023-1.17-.067a13.995 13.995 0 007.557 2.209c9.053 0 13.998-7.496 13.998-13.985 0-.21 0-.42-.015-.63A9.935 9.935 0 0024 4.59z"/>
                      </svg>
                      Twitter
                    </a>
                  )}
                  {profileUser.github && (
                    <a href={profileUser.github} target="_blank" rel="noopener noreferrer" className="connect-link">
                      <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
                        <path d="M12 0c-6.626 0-12 5.373-12 12 0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23.957-.266 1.983-.399 3.003-.404 1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576 4.765-1.589 8.199-6.086 8.199-11.386 0-6.627-5.373-12-12-12z"/>
                      </svg>
                      GitHub
                    </a>
                  )}
                </div>
              </div>

              {/* Logout Card - Only for own profile */}
              {isOwnProfile && (
                <div className="profile-card logout-card">
                  <button className="logout-btn" onClick={handleLogout}>
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"></path>
                      <polyline points="16 17 21 12 16 7"></polyline>
                      <line x1="21" y1="12" x2="9" y2="12"></line>
                    </svg>
                    Logout
                  </button>
                </div>
              )}
            </div>
          </aside>

          {/* Main Content */}
          <div className="profile-main-content">
            {/* About Card */}
            <div className="content-card">
              <h3 className="card-title">About</h3>
              <p className="card-text">
                {profileUser.bio || 'No bio information available.'}
              </p>
            </div>

            {/* Skills Card */}
            <div className="content-card">
              <h3 className="card-title">Skills</h3>
              <div className="skills-list">
                {profileUser.primarySkill && (
                  <span className="skill-badge primary">{profileUser.primarySkill}</span>
                )}
                {profileUser.secondarySkill && (
                  <span className="skill-badge secondary">{profileUser.secondarySkill}</span>
                )}
                {profileUser.additionalSkills && profileUser.additionalSkills.split(',').map((skill, index) => (
                  <span key={index} className="skill-badge">{skill.trim()}</span>
                ))}
              </div>
            </div>

            {/* Stats Card */}
            <div className="content-card">
              <h3 className="card-title">Statistics</h3>
              <div className="stats-grid">
                <div className="stat-item">
                  <div className="stat-value">0</div>
                  <div className="stat-label">Gigs Completed</div>
                </div>
                <div className="stat-item">
                  <div className="stat-value">0</div>
                  <div className="stat-label">Reviews</div>
                </div>
                <div className="stat-item">
                  <div className="stat-value">0</div>
                  <div className="stat-label">Connections</div>
                </div>
              </div>
            </div>

            {/* Portfolio Card */}
            <div className="content-card">
              <h3 className="card-title">Portfolio</h3>
              <p className="card-text">
                {profileUser.portfolio || 'No portfolio information available.'}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Profile;
