/**
 * Staff (platform ops) vs Drops audience (staff + creatives).
 *
 * Staff:
 * - role: admin | super_admin | moderator
 * - userType: admin | super_admin
 *
 * Creative accounts on KRE8:
 * - userType: freelancer  (primary public “creative” class in signup)
 * - userType: creative    (legacy / explicit, if set in DB)
 *
 * Not included: company, professional, client, and other non-talent types.
 */

export function isStaff(user) {
  if (!user) return false;

  const role = String(user.role || '').toLowerCase();
  const userType = String(user.userType || '').toLowerCase();

  if (['admin', 'super_admin', 'moderator'].includes(role)) return true;
  if (['admin', 'super_admin'].includes(userType)) return true;

  return false;
}

/** Talent / creator side of the marketplace. */
export function isCreative(user) {
  if (!user) return false;
  const userType = String(user.userType || '').toLowerCase();
  // Signup only allows freelancer (not “creative”) — map both.
  return userType === 'creative' || userType === 'freelancer';
}

/** Home feed, My Drops, Library, Wallet, create/edit Drop. */
export function canAccessDrops(user) {
  return isStaff(user) || isCreative(user);
}
