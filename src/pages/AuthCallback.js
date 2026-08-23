import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import { useUser } from '../context/UserContext';
import { useNotifications } from '../context/NotificationContext';
import { buildApiUrl } from '../utils/api';

const AuthCallback = () => {
  const navigate = useNavigate();
  const { setUser } = useUser();
  const { addNotification } = useNotifications();

  useEffect(() => {
    const handleAuthCallback = async () => {
      // Get token and success flag from URL parameters (HashRouter format)
      const hash = window.location.hash;
      const urlParams = new URLSearchParams(hash.split('?')[1] || '');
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
        navigate('/login');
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
            
            // Check if this is a new user (profile not complete or no userType)
            const isNewUser = !userData.user.profileComplete || !userData.user.userType;
            
            if (isNewUser) {
              // Check if they have a userType set
              if (userData.user.userType) {
                // They have a type but incomplete profile - go to appropriate complete profile page
                const completeProfilePath = `/complete-profile/${userData.user.userType}`;
                addNotification({
                  type: 'success',
                  message: `Welcome to KRE8! Let's complete your ${userData.user.userType} profile to get started.`,
                  action: completeProfilePath
                });
                navigate(completeProfilePath);
              } else {
                // No userType set - go to choose account type
                addNotification({
                  type: 'success',
                  message: `Welcome to KRE8! Let's set up your account to get started.`,
                  action: '/choose-type'
                });
                navigate('/choose-type');
              }
            } else {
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
          toast.error('Login successful, but failed to load user data');
          navigate('/login');
        }
      } else {
        // No token - redirect to login
        toast.error('Authentication failed.');
        navigate('/login');
      }

      // Clean up URL (remove hash parameters)
      if (window.location.hash.includes('?')) {
        window.history.replaceState({}, document.title, window.location.pathname + window.location.hash.split('?')[0]);
      }
    };

    handleAuthCallback();
  }, [navigate, setUser, addNotification]);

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
