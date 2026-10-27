import React, { useState } from 'react';
import { Helmet } from 'react-helmet-async';
import { toast } from 'react-toastify';
import EditProfileModal from '../components/EditProfileModal';
import ProfileRoleBadges from '../components/ProfileRoleBadges';
import { buildSocialLink, socialDisplayLabel, hasAnySocial } from '../utils/helpers';
import './ProfileNew.css';

/** Display username without a leading @ (does not change stored value). */
function displayUsername(value) {
  return String(value || '').replace(/^@+/, '').trim() || 'user';
}

function initials(name = '') {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

async function copyText(text) {
  if (navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(text);
    return;
  }
  const ta = document.createElement('textarea');
  ta.value = text;
  ta.setAttribute('readonly', '');
  ta.style.position = 'fixed';
  ta.style.left = '-9999px';
  document.body.appendChild(ta);
  ta.select();
  document.execCommand('copy');
  document.body.removeChild(ta);
}

const ProfileRegular = ({
  profileUser,
  currentUser,
  isCurrentUser,
  onProfileUpdate,
}) => {
  const [isEditOpen, setIsEditOpen] = useState(false);

  const handle = displayUsername(
    profileUser.username || (profileUser.email ? profileUser.email.split('@')[0] : '') || 'user'
  );
  const displayName = profileUser.fullName || handle;
  const profileUrl = `https://kre8.ng/p/${handle}`;
  const bio = String(profileUser.bio || '').trim();
  const desc =
    bio.slice(0, 155) ||
    `${displayName} (@${handle}) on KRE8 — creator marketplace for Nigerian talent.`;

  const handleShare = async () => {
    const url = `${window.location.origin}/p/${handle}`;
    try {
      await copyText(url);
      toast.success('Profile link copied');
    } catch {
      toast.error('Could not copy link');
    }
  };

  const socials = [
    { key: 'instagram', value: profileUser.instagram },
    { key: 'twitter', value: profileUser.twitter },
    { key: 'tiktok', value: profileUser.tiktok },
    { key: 'linkedin', value: profileUser.linkedin },
    { key: 'facebook', value: profileUser.facebook },
    { key: 'website', value: profileUser.portfolio },
  ].filter((s) => s.value);

  return (
    <div className="profile-page-light">
      <Helmet>
        <title>{`${displayName} (@${handle}) · KRE8`}</title>
        <meta name="description" content={desc} />
        <link rel="canonical" href={profileUrl} />
        <meta property="og:type" content="profile" />
        <meta property="og:title" content={`${displayName} · KRE8`} />
        <meta property="og:description" content={desc} />
        <meta property="og:url" content={profileUrl} />
        <meta property="og:site_name" content="KRE8" />
        {profileUser.profilePicture ? (
          <meta property="og:image" content={profileUser.profilePicture} />
        ) : null}
        <meta name="twitter:card" content="summary" />
        <meta name="twitter:title" content={`${displayName} · KRE8`} />
        <meta name="twitter:description" content={desc} />
        {profileUser.profilePicture ? (
          <meta name="twitter:image" content={profileUser.profilePicture} />
        ) : null}
      </Helmet>

      <div className="profile-main-wrapper">
        <div className="profile-title-bar">
          <div>
            <h1 className="profile-page-title">
              {isCurrentUser ? (
                <>
                  Your <span className="title-green">profile</span>
                </>
              ) : (
                <span className="title-green">{handle}</span>
              )}
            </h1>
            <p className="profile-page-subtitle">Creator on KRE8</p>
          </div>
          <div className="profile-title-bar-actions">
            {isCurrentUser ? (
              <button
                type="button"
                className="edit-profile-button"
                onClick={() => setIsEditOpen(true)}
              >
                Edit profile
              </button>
            ) : null}
            <button type="button" className="share-profile-button" onClick={handleShare}>
              Share
            </button>
          </div>
        </div>

        <div className="profile-two-column">
          <aside className="profile-sidebar">
            <div className="profile-user-card mobile-order-1">
              <div className="profile-avatar-circle">
                {profileUser.profilePicture ? (
                  <img src={profileUser.profilePicture} alt="" />
                ) : (
                  initials(displayName)
                )}
              </div>
              <h2 className="profile-user-name">{displayName}</h2>
              <p className="profile-user-handle">{handle}</p>
              <ProfileRoleBadges profileUser={profileUser} viewer={currentUser} />
              {profileUser.location ? (
                <p className="profile-user-location">{profileUser.location}</p>
              ) : null}
            </div>

            {hasAnySocial(profileUser) || socials.length > 0 ? (
              <div className="profile-connect-card mobile-order-3">
                <h3 className="sidebar-card-title">Connect</h3>
                {socials.map((s) => {
                  const href =
                    s.key === 'website'
                      ? (String(s.value).startsWith('http') ? s.value : `https://${s.value}`)
                      : buildSocialLink(s.key, s.value) || s.value;
                  const label =
                    s.key === 'website'
                      ? 'Website'
                      : socialDisplayLabel(s.key, s.value);
                  return (
                    <a
                      key={s.key}
                      className="connect-link"
                      href={href}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      {label}
                    </a>
                  );
                })}
              </div>
            ) : null}
          </aside>

          <div className="profile-main-content">
            <div className="content-card mobile-order-2">
              <h3 className="content-card-title">About</h3>
              {profileUser.bio ? (
                <p className="about-me-text">{profileUser.bio}</p>
              ) : (
                <div className="about-empty-state">
                  <p>
                    {isCurrentUser
                      ? 'Add a short bio so people know what you make.'
                      : 'No bio yet.'}
                  </p>
                  {isCurrentUser ? (
                    <button
                      type="button"
                      className="edit-profile-button"
                      style={{ marginTop: 12 }}
                      onClick={() => setIsEditOpen(true)}
                    >
                      Edit profile
                    </button>
                  ) : null}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {isEditOpen && (
        <EditProfileModal
          isOpen={isEditOpen}
          onClose={() => setIsEditOpen(false)}
          user={profileUser}
          onUpdateProfile={(updated) => {
            if (updated && onProfileUpdate) onProfileUpdate(updated);
            setIsEditOpen(false);
          }}
        />
      )}
    </div>
  );
};

export default ProfileRegular;
