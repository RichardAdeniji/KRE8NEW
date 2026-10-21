import React from 'react';
import { isStaff } from '../utils/staff';
import { formatUserTypeLabel, isStaffUserType } from '../utils/accountTypes';

function formatPlatformRoleLabel(role) {
  if (!role || role === 'user') return '';
  if (role === 'admin') return 'Staff · Admin';
  if (role === 'moderator') return 'Moderator';
  return role.replace(/\b\w/g, (c) => c.toUpperCase());
}

/**
 * Account + platform role badges.
 * Public class is always Creative. Staff badges only for staff viewers.
 */
export default function ProfileRoleBadges({ profileUser, viewer }) {
  if (!profileUser) return null;

  const userType = profileUser.userType;
  const role = profileUser.role;
  const isStaffAccountType = isStaffUserType(userType);
  const isStaffPlatformRole = role && role !== 'user';
  const viewerIsStaff = isStaff(viewer);

  const showAccountBadge = userType && (!isStaffAccountType || viewerIsStaff);
  const showPlatformBadge = isStaffPlatformRole && viewerIsStaff;

  if (!showAccountBadge && !showPlatformBadge) return null;

  return (
    <div className="profile-role-badges" aria-label="Account type and roles">
      {showAccountBadge ? (
        <span
          className={`profile-badge profile-badge--account profile-badge--account-${String(
            isStaffAccountType ? userType : 'creative'
          ).replace(/_/g, '-')}`}
        >
          {formatUserTypeLabel(userType)}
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
