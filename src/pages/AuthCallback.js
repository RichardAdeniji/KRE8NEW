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
      const urlParams = new URLSearchParams(window.location.search);
      const token = urlParams.get('token');
      const success = urlParams.get('success');
      const error = urlParams.get('error');

      window.history.replaceState({}, document.title, '/auth/callback');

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
        localStorage.setItem('kre8_token', token);

        try {
          const response = await fetch(buildApiUrl('/users/profile'), {
            headers: {
              'Authorization': `Bearer ${token}`
            }
          });

          if (response.ok) {
            const userData = await response.json();
            setUser(userData.user);
            setIsAuthenticated(true);

            const isNewUser = !userData.user.profileComplete || !userData.user.userType;

            if (isNewUser) {
              if (userData.user.userType) {
                const completeProfilePath = `/complete-profile/${userData.user.userType}`;
                toast.success(`Welcome to KRE8! Let's complete your ${userData.user.userType} profile to get started.`);
                addNotification({
                  type: 'success',
                  message: `Welcome to KRE8! Let's complete your ${userData.user.userType} profile to get started.`,
                  action: completeProfilePath
                });
                navigate(completeProfilePath);
              } else {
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
              navigate('/profile');
            }
          } else {
            throw new Error('Failed to fetch user data');
          }
        } catch (error) {
          console.error('Profile fetch error:', error);
          toast.error('Login successful, but failed to load user data. Please try again.');
          localStorage.removeItem('kre8_token');
          navigate('/auth');
        }
      } else {
        toast.error('Authentication failed.');
        navigate('/auth');
      }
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
