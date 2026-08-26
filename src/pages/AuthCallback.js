import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import { useUser } from '../context/UserContext';
import { useNotifications } from '../context/NotificationContext';
import { buildApiUrl } from '../utils/api';

const AuthCallback = () => {
  const navigate = useNavigate();
  const { setUser, setIsAuthenticated } = useUser();
  const { addNotification } = useNotifications();

  useEffect(() => {
    const handleAuthCallback = async () => {
      // Get token and success flag from URL parameters (BrowserRouter format - use search, not hash)
      const urlParams = new URLSearchParams(window.location.search);
      const token = urlParams.get('token');
      const success = urlParams.get('success');
      const error = urlParams.get('error');

      if (error || success !== 'true') {
        let errorMessage = 'Authentication failed. Please try again.';

        if (error === 'google-auth-failed') {
          errorMessage = 'Google authentication failed. Please try again.';
        } else if (error === 'no-user') {
          errorMessage = 'Unable to create user account. Please contact support.';
        } else if (error === 'auth-failed') {
          errorMessage = 'Authentication failed. Please try again.';
        }

        toast.error(errorMessage);
        navigate('/auth');
        return;
      }

      if (token) {
        // Store token in localStorage
        localStorage.setItem('kre8_token', token);

        try {
          // Fetch user details using the token
          const response = await fetch(buildApiUrl('/users/profile'), {
            headers: {
              'Authorization': `Bearer ${token}`
            }
          });

          if (response.ok) {
            const userData = await response.json();
            setUser(userData.user);
            setIsAuthenticated(true);

            // Check if this is a new user (profile not complete or no userType)
            const isNewUser = !userData.user.profileComplete || !userData.user.userType;

            if (isNewUser) {
              // Check if they have a userType set
              if (userData.user.userType) {
                // They have a type but incomplete profile - go to appropriate complete profile page
                const completeProfilePath = `/complete-profile/${userData.user.userType}`;
                toast.success(`Welcome to KRE8! Let's complete your ${userData.user.userType} profile to get started.`);
                addNotification({
                  type: 'success',
                  message: `Welcome to KRE8! Let's complete your ${userData.user.userType} profile to get started.`,
                  action: completeProfilePath
                });
                navigate(completeProfilePath);
              } else {
                // No userType set - go to choose account type
                toast.success('Welcome to KRE8! Let\'s set up your account to get started.');
                addNotification({
                  type: 'success',
                  message: `Welcome to KRE8! Let's set up your account to get started.`,
                  action: '/choose-type'
                });
                navigate('/choose-type');
              }
            } else {
              toast.success('Welcome back! Ready to explore new opportunities?');
              addNotification({
                type: 'success',
                message: `Welcome back! Ready to explore new opportunities?`,
                action: '/gigs'
              });

              // Returning user - go to profile page
              navigate('/profile');
            }
          } else {
            throw new Error('Failed to fetch user data');
          }
        } catch (error) {
          console.error('Profile fetch error:', error);
          console.error('Error details:', {
            message: error.message,
            status: error.response?.status,
            statusText: error.response?.statusText
          });
          toast.error('Login successful, but failed to load user data. Please try again.');
          localStorage.removeItem('kre8_token');
          navigate('/auth');
        }
      } else {
        // No token - redirect to auth
        toast.error('Authentication failed.');
        navigate('/auth');
      }

      // Clean up URL (remove query parameters)
      window.history.replaceState({}, document.title, '/auth/callback');
    };

    handleAuthCallback();
  }, [navigate, setUser, setIsAuthenticated, addNotification]);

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
