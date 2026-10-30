import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useUser } from '../context/UserContext';
import { loginPath } from '../utils/authRedirect';

/**
 * Any signed-in user (buyer or creator). Used for purchase / library routes.
 */
const RequireAuth = ({ children }) => {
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

  return children;
};

export default RequireAuth;
