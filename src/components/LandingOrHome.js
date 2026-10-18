import React from 'react';
import { Navigate } from 'react-router-dom';
import { useUser } from '../context/UserContext';
import { isStaff } from '../utils/staff';
import Landing from '../pages/Landing';

/**
 * `/` — marketing Landing for guests and regular users.
 * Staff pilot only: redirect authenticated staff to /home feed.
 */
const LandingOrHome = () => {
  const { user, isAuthenticated, loading } = useUser();

  if (loading) {
    return (
      <div
        style={{
          minHeight: '40vh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: 'var(--color-paper, #F4F1EC)',
          color: 'var(--color-muted, #6B6A66)',
          fontFamily: 'Figtree, system-ui, sans-serif',
        }}
      >
        Loading…
      </div>
    );
  }

  // Drops home feed is staff pilot — do not pull regular users off the landing page
  if (isAuthenticated && isStaff(user)) {
    return <Navigate to="/home" replace />;
  }

  return <Landing />;
};

export default LandingOrHome;
