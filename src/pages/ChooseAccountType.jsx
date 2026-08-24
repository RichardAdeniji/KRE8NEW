import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import { useUser } from '../context/UserContext';
import { buildApiUrl } from '../utils/api';
import './CompleteProfile.css';

const ChooseAccountType = () => {
  const navigate = useNavigate();
  const { user } = useUser();
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    // Redirect if not authenticated
    if (!user) {
      navigate('/auth');
      return;
    }

    // If profile is already complete, redirect to profile
    if (user.profileComplete) {
      navigate('/profile');
      return;
    }

    // If user already has a userType set, redirect to appropriate complete profile page
    if (user.userType) {
      if (user.userType === 'freelancer') {
        navigate('/complete-profile/freelancer');
      } else if (user.userType === 'company') {
        navigate('/complete-profile/company');
      } else {
        // For other user types, go to profile
        navigate('/profile');
      }
      return;
    }
  }, [user, navigate]);

  const handleTypeSelection = async (userType) => {
    setIsLoading(true);

    try {
      const token = localStorage.getItem('kre8_token');

      const response = await fetch(buildApiUrl('/users/profile'), {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ userType })
      });

      const data = await response.json();

      if (response.ok) {
        toast.success(`Account type set to ${userType === 'freelancer' ? 'Creative' : 'Client'}`);
        
        // Redirect to the appropriate complete profile page
        if (userType === 'freelancer') {
          navigate('/complete-profile/freelancer');
        } else if (userType === 'company') {
          navigate('/complete-profile/company');
        }
      } else {
        toast.error(data.message || 'Failed to set account type');
      }
    } catch (error) {
      toast.error('An error occurred. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="complete-profile-page">
      <div className="complete-profile-container">
        <div className="complete-profile-header">
          <h1 className="complete-profile-heading">Choose Your Account Type</h1>
          <p className="complete-profile-subtext">
            Select the type of account that best describes you to get started with KRE8.
          </p>
        </div>

        <div className="account-type-cards">
          <div 
            className={`account-type-card ${isLoading ? 'disabled' : ''}`}
            onClick={() => !isLoading && handleTypeSelection('freelancer')}
          >
            <div className="account-type-icon">
              <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path>
                <circle cx="12" cy="7" r="4"></circle>
              </svg>
            </div>
            <h3 className="account-type-title">Creative</h3>
            <p className="account-type-description">
              For individuals who want to showcase skills, find gigs, and work with clients.
            </p>
            <div className="account-type-features">
              <span className="feature-item">✓ Showcase portfolio</span>
              <span className="feature-item">✓ Find freelance gigs</span>
              <span className="feature-item">✓ Connect with clients</span>
            </div>
          </div>

          <div 
            className={`account-type-card ${isLoading ? 'disabled' : ''}`}
            onClick={() => !isLoading && handleTypeSelection('company')}
          >
            <div className="account-type-icon">
              <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <rect x="2" y="7" width="20" height="14" rx="2" ry="2"></rect>
                <path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"></path>
              </svg>
            </div>
            <h3 className="account-type-title">Client</h3>
            <p className="account-type-description">
              For businesses and organizations looking to hire and post opportunities.
            </p>
            <div className="account-type-features">
              <span className="feature-item">✓ Post job listings</span>
              <span className="feature-item">✓ Hire talent</span>
              <span className="feature-item">✓ Manage applications</span>
            </div>
          </div>
        </div>

        {isLoading && (
          <div className="loading-state">
            <div className="spinner"></div>
            <p>Setting up your account...</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default ChooseAccountType;