import React from 'react';
import { Navigate } from 'react-router-dom';
import { useUser } from '../context/UserContext';
import Landing from '../pages/Landing';

/**
 * `/` — marketing Landing when logged out;
 * app Home feed when logged in.
 */
const LandingOrHome = () => {
  const { isAuthenticated, loading } = useUser();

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

  if (isAuthenticated) {
    return <Navigate to="/home" replace />;
  }

  return <Landing />;
};

export default LandingOrHome;
