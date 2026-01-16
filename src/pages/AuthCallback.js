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

      console.log('Auth callback params:', { token, success, error, hash });

      if (error || success !== 'true') {
        console.log('Auth callback error detected:', { error, success });
        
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
            
            // Check if this is a new user (profile not complete)
            const isNewUser = !userData.user.profileComplete || !userData.user.primarySkill;
            
            if (isNewUser) {
              toast.success(`Welcome to KRE8, ${userData.user.fullName.split(' ')[0]}! 🎉`);
              
              addNotification({
                type: 'success',
                message: `Welcome to KRE8! Let's complete your profile to get started.`,
                action: '/profile'
              });
              
              // New user - go to profile to complete setup
              navigate('/profile');
            } else {
              toast.success(`Welcome back, ${userData.user.fullName.split(' ')[0]}! 👋`);
              
              addNotification({
                type: 'success',
                message: `Welcome back! Ready to explore new opportunities?`,
                action: '/gigs'
              });
              
              // Returning user - go to dashboard
              navigate('/dashboard');
            }
          } else {
            throw new Error('Failed to fetch user data');
          }
        } catch (error) {
          console.error('Error fetching user:', error);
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
