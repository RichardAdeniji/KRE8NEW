import React from 'react';
import { isStaff } from '../utils/staff';

const STAFF_ACCOUNT_TYPES = new Set(['admin', 'super_admin', 'moderator', 'platform_admin']);

function formatAccountTypeLabel(userType) {
  if (!userType) return '';
  const labels = {
    freelancer: 'Freelancer',
    company: 'Company',
    professional: 'Professional',
    client: 'Client',
    admin: 'Admin',
    super_admin: 'Super Admin',
  };
  return (
    labels[userType] ||
    String(userType).replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())
  );
}

function formatPlatformRoleLabel(role) {
  if (!role || role === 'user') return '';
  if (role === 'admin') return 'Staff · Admin';
  if (role === 'moderator') return 'Moderator';
  return role.replace(/\b\w/g, (c) => c.toUpperCase());
}

/**
 * Account + platform role badges.
 * Admin / Super Admin / staff platform roles are only visible to staff viewers.
 */
export default function ProfileRoleBadges({ profileUser, viewer }) {
  if (!profileUser) return null;

  const userType = profileUser.userType;
  const role = profileUser.role;
  const isStaffAccountType = STAFF_ACCOUNT_TYPES.has(userType);
  const isStaffPlatformRole = role && role !== 'user';
  const viewerIsStaff = isStaff(viewer);

  const showAccountBadge = userType && (!isStaffAccountType || viewerIsStaff);
  const showPlatformBadge = isStaffPlatformRole && viewerIsStaff;

  if (!showAccountBadge && !showPlatformBadge) return null;

  return (
    <div className="profile-role-badges" aria-label="Account type and roles">
      {showAccountBadge ? (
        <span
          className={`profile-badge profile-badge--account profile-badge--account-${String(userType).replace(/_/g, '-')}`}
        >
          {userType === 'professional' ? (
            <>
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
                <rect x="2" y="7" width="20" height="14" rx="2" ry="2" />
                <path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h4a2 2 0 0 0 2-2z" />
              </svg>
              {formatAccountTypeLabel(userType)}
            </>
          ) : userType === 'company' ? (
            <>
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
                <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
              </svg>
              {formatAccountTypeLabel(userType)}
            </>
          ) : (
            formatAccountTypeLabel(userType)
          )}
        </span>
      ) : null}
      {showPlatformBadge ? (
        <span className={`profile-badge profile-badge--platform profile-badge--platform-${role}`}>
          {formatPlatformRoleLabel(role)}
        </span>
      ) : null}
    </div>
  );
}
