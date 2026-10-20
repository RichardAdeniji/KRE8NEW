/**
 * Staff (platform ops) vs Drops audience (staff + creatives).
 *
 * Staff:
 * - role: admin | super_admin | moderator
 * - userType: admin | super_admin
 *
 * Creative (seller / feed participant):
 * - userType: creative
 *
 * Everyone else (freelancer, professional, business, …) stays off Drops UI.
 */

export function isStaff(user) {
  if (!user) return false;

  const role = String(user.role || '').toLowerCase();
  const userType = String(user.userType || '').toLowerCase();

  if (['admin', 'super_admin', 'moderator'].includes(role)) return true;
  if (['admin', 'super_admin'].includes(userType)) return true;

  return false;
}

export function isCreative(user) {
  if (!user) return false;
  const userType = String(user.userType || '').toLowerCase();
  return userType === 'creative';
}

/** Home feed, My Drops, Library, Wallet, create/edit Drop. */
export function canAccessDrops(user) {
  return isStaff(user) || isCreative(user);
}
