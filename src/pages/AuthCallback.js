import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';

const AuthCallback = () => {
  const navigate = useNavigate();

  useEffect(() => {
    const handleAuthCallback = () => {
      // Get token and newUser flag from URL parameters
      const urlParams = new URLSearchParams(window.location.search);
      const token = urlParams.get('token');
      const newUser = urlParams.get('newUser') === 'true';
      const error = urlParams.get('error');

      if (error) {
        toast.error('Authentication failed. Please try again.');
        navigate('/login');
        return;
      }

      if (token) {
        // Store token in localStorage
        localStorage.setItem('token', token);

        if (newUser) {
          // New user - redirect to onboarding
          toast.success('Welcome! Please complete your profile.');
          navigate('/onboarding');
        } else {
          // Existing user - redirect to dashboard
          toast.success('Successfully signed in!');
          navigate('/');
        }
      } else {
        // No token - redirect to login
        toast.error('Authentication failed.');
        navigate('/login');
      }

      // Clean up URL
      window.history.replaceState({}, document.title, window.location.pathname);
    };

    handleAuthCallback();
  }, [navigate]);

  return (
    <div className="auth-callback">
      <div className="auth-callback-content">
        <div className="spinner"></div>
        <p>Completing sign-in...</p>
      </div>
    </div>
  );
};

export default AuthCallback;
