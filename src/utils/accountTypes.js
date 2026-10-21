/**
 * KRE8 account classes (userType)
 *
 * Public product surface is Creative only.
 * Staff is admin / super_admin (assigned by super admin, never via public signup).
 *
 * DB enum may still contain legacy values (company, professional, client).
 * Treat those as Creative in product UI; do not create them for new users.
 */

export const CREATIVE_USER_TYPE = 'creative';

export const STAFF_USER_TYPES = ['admin', 'super_admin'];

/** Types admins may assign in the dashboard */
export const ASSIGNABLE_USER_TYPES = [
  CREATIVE_USER_TYPE,
  'admin',
  'super_admin',
];

/** Labels for product UI */
export const USER_TYPE_LABELS = {
  creative: 'Creative',
  freelancer: 'Creative', // legacy
  company: 'Creative', // legacy
  professional: 'Creative', // legacy
  client: 'Creative', // legacy
  admin: 'Admin',
  super_admin: 'Super Admin',
};

export function isStaffUserType(userType) {
  return STAFF_USER_TYPES.includes(userType);
}

export function isCreativeUserType(userType) {
  if (!userType) return true; // default product class
  if (isStaffUserType(userType)) return false;
  return true; // creative + any legacy public type
}

export function formatUserTypeLabel(userType) {
  if (!userType) return 'Creative';
  return USER_TYPE_LABELS[userType] || 'Creative';
}
