import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useUser } from '../context/UserContext';
import { isOnboardingExempt, onboardingPath, isOnboardingRoute } from '../utils/authRedirect';

const RequireProfile = ({ children }) => {
  const { user, isAuthenticated, loading } = useUser();
  const location = useLocation();

  if (loading) return children;
  if (!isAuthenticated || !user) return children;
  if (isOnboardingExempt(user)) return children;
  if (isOnboardingRoute(location.pathname)) return children;

  return <Navigate to={onboardingPath(user)} replace />;
};

export default RequireProfile;
