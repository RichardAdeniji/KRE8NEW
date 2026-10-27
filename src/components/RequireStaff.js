import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useUser } from '../context/UserContext';
import { canAccessDrops } from '../utils/staff';
import { loginPath } from '../utils/authRedirect';

/**
 * Gate Drops surfaces to staff + creative/freelancer accounts.
 * Unauthenticated → login with next= return path.
 * Other account types → landing.
 */
const RequireStaff = ({ children }) => {
  const { user, isAuthenticated, loading } = useUser();
  const location = useLocation();

  if (loading) {
    return (
      <div
        style={{
          minHeight: '40vh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: 'var(--color-muted, #6B6A66)',
          fontFamily: 'inherit',
        }}
      >
        Loading…
      </div>
    );
  }

  if (!isAuthenticated || !user) {
    const next = `${location.pathname}${location.search || ''}`;
    return <Navigate to={loginPath(next)} replace />;
  }

  if (!canAccessDrops(user)) {
    return <Navigate to="/" replace />;
  }

  return children;
};

export default RequireStaff;
