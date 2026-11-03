import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { useUser } from '../context/UserContext';
import { isStaff } from '../utils/staff';
import { setToastAudience } from '../utils/kre8Toast';

/**
 * Keeps toast chrome in sync:
 * - staff design on /admin/* or for admin/moderator accounts
 * - user design for everyone else (creators, buyers, guests)
 */
export default function ToastAudienceSync() {
  const { user, loading } = useUser();
  const { pathname } = useLocation();

  useEffect(() => {
    if (loading) return;
    const onAdminPath = pathname === '/admin' || pathname.startsWith('/admin/');
    const audience = onAdminPath || isStaff(user) ? 'staff' : 'user';
    setToastAudience(audience);
  }, [user, loading, pathname]);

  return null;
}
