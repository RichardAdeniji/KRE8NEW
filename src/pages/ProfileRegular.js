import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { toast } from 'react-toastify';
import Navbar from '../components/Navbar';
import EditProfileModal from '../components/EditProfileModal';
import ProfileRoleBadges from '../components/ProfileRoleBadges';
import { buildSocialLink, socialDisplayLabel, hasAnySocial } from '../utils/helpers';
import './ProfileNew.css';

function initials(name = '') {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

/**
 * Classic / marketplace-style profile for creatives and other non-staff accounts.
 * Staff use ProfileCreator (Drops shopfront) instead.
 */
const ProfileRegular = ({
  profileUser,
  currentUser,
  isCurrentUser,
  onProfileUpdate,
}) => {
  const [isEditOpen, setIsEditOpen] = useState(false);

  const handle = profileUser.username || profileUser.email?.split('@')[0] || 'user';
  const displayName = profileUser.fullName || handle;
  const skills = [profileUser.primarySkill, profileUser.secondarySkill].filter(Boolean);
  let extraSkills = [];
  try {
    if (profileUser.additionalSkills) {
      const parsed =
        typeof profileUser.additionalSkills === 'string'
          ? JSON.parse(profileUser.additionalSkills)
          : profileUser.additionalSkills;
      if (Array.isArray(parsed)) extraSkills = parsed.filter(Boolean);
    }
  } catch {
    /* ignore */
  }
  const allSkills = [...skills, ...extraSkills].filter(
    (s, i, arr) => arr.indexOf(s) === i
  );

  const handleShare = async () => {
    const url = `${window.location.origin}/p/${handle}`;
    try {
      if (navigator.share) {
        await navigator.share({ title: displayName, url });
      } else {
        await navigator.clipboard.writeText(url);
        toast.success('Profile link copied');
      }
    } catch {
      /* cancelled */
    }
  };

  const socials = [
    { key: 'instagram', value: profileUser.instagram },
    { key: 'twitter', value: profileUser.twitter },
    { key: 'tiktok', value: profileUser.tiktok },
    { key: 'linkedin', value: profileUser.linkedin },
    { key: 'facebook', value: profileUser.facebook },
    { key: 'portfolio', value: profileUser.portfolio },
  ].filter((s) => s.value);

  return (
    <div className="profile-page-light">
      <Helmet>
        <title>{displayName} · KRE8</title>
      </Helmet>
      <Navbar />

      <div className="profile-main-wrapper">
        <div className="profile-title-bar">
          <div>
            <h1 className="profile-page-title">
              {isCurrentUser ? (
                <>
                  Your <span className="title-green">profile</span>
                </>
              ) : (
                <>
                  <span className="title-green">@{handle}</span>
                </>
              )}
            </h1>
            <p className="profile-page-subtitle">
              {profileUser.primarySkill
                ? profileUser.primarySkill
                : 'Creator on KRE8'}
            </p>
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
              <h2 className="profile-user-fullname">{displayName}</h2>
              <p className="profile-user-handle">@{handle}</p>
              <ProfileRoleBadges profileUser={profileUser} viewer={currentUser} />
              {profileUser.location ? (
                <p className="profile-user-location">{profileUser.location}</p>
              ) : null}
            </div>

            {hasAnySocial(profileUser) || socials.length > 0 ? (
              <div className="profile-connect-card mobile-order-3">
                <h3 className="sidebar-card-title">Connect</h3>
                {socials.map((s) => {
                  const href = buildSocialLink(s.key, s.value) || s.value;
                  return (
                    <a
                      key={s.key}
                      className="connect-link"
                      href={href}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      {socialDisplayLabel(s.key, s.value)}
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

            {allSkills.length > 0 ? (
              <div className="content-card mobile-order-4">
                <h3 className="content-card-title">Skills</h3>
                <div className="skills-tags">
                  {allSkills.map((s) => (
                    <span key={s} className="skill-tag">
                      {s}
                    </span>
                  ))}
                </div>
              </div>
            ) : null}

            <div className="content-card mobile-order-5">
              <h3 className="content-card-title">Portfolio</h3>
              <p className="about-me-text" style={{ marginBottom: 0 }}>
                {isCurrentUser
                  ? 'Your public work stays here. Drops shopfront is rolling out to staff first — creatives keep this profile for now.'
                  : 'This creator is on the standard KRE8 profile.'}
              </p>
              {isCurrentUser ? (
                <p style={{ marginTop: 12, marginBottom: 0 }}>
                  <Link to="/home" style={{ color: 'var(--color-leaf, #24844F)', fontWeight: 600 }}>
                    Browse the feed
                  </Link>
                </p>
              ) : null}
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
