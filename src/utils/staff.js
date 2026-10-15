/** Staff = admin role or admin / super_admin userType */
export function isStaff(user) {
  if (!user) return false;
  return (
    user.role === 'admin' ||
    user.role === 'super_admin' ||
    ['admin', 'super_admin'].includes(user.userType)
  );
}
