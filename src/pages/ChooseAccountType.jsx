import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useUser } from '../context/UserContext';
import { buildApiUrl } from '../utils/api';
import { CREATIVE_USER_TYPE } from '../utils/accountTypes';

/**
 * Legacy route. KRE8 only has Creative (public) + staff.
 * Always assign Creative and send users to /home.
 */
const ChooseAccountType = () => {
  const navigate = useNavigate();
  const { user, refreshProfile } = useUser();

  useEffect(() => {
    if (!user) {
      navigate('/auth');
      return;
    }

    let cancelled = false;

    (async () => {
      try {
        if (user.userType !== CREATIVE_USER_TYPE && user.userType !== 'admin' && user.userType !== 'super_admin') {
          const token = localStorage.getItem('kre8_token');
          await fetch(buildApiUrl('/users/profile'), {
            method: 'PUT',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({ userType: CREATIVE_USER_TYPE }),
          });
          if (!cancelled) await refreshProfile();
        }
      } catch (e) {
        console.error(e);
      } finally {
        if (!cancelled) navigate('/home', { replace: true });
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [user, navigate, refreshProfile]);

  return (
    <div className="complete-profile-page">
      <div className="complete-profile-container">
        <div className="complete-profile-header">
          <h1 className="complete-profile-heading">Setting up your Creative account…</h1>
          <p className="complete-profile-subtext">You will be redirected to home shortly.</p>
        </div>
      </div>
    </div>
  );
};

export default ChooseAccountType;
