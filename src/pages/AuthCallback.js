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
        toast.error('Authentication failed. Please try again.');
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
            
            toast.success(`Welcome back, ${userData.user.fullName.split(' ')[0]}! 👋`);
            
            addNotification({
              type: 'success',
              message: `Welcome back, ${userData.user.fullName.split(' ')[0]}! Ready to explore new opportunities?`,
              action: '/gigs'
            });

            // Check if profile is complete
            if (!userData.user.profileComplete) {
              navigate('/profile');
            } else {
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
