/**
 * Staff who can access KRE8 Drops during pilot.
 * Matches AdminDashboard access + moderators.
 *
 * - role: admin | super_admin | moderator
 * - userType: admin | super_admin
 */
export function isStaff(user) {
  if (!user) return false;

  const role = String(user.role || '').toLowerCase();
  const userType = String(user.userType || '').toLowerCase();

  if (['admin', 'super_admin', 'moderator'].includes(role)) return true;
  if (['admin', 'super_admin'].includes(userType)) return true;

  return false;
}
