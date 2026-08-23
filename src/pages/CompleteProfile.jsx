import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import { useUser } from '../context/UserContext';
import { buildApiUrl } from '../utils/api';
import './CompleteProfile.css';

const CompleteProfile = () => {
  const navigate = useNavigate();
  const { user, refreshProfile } = useUser();
  const [isLoading, setIsLoading] = useState(false);
  
  const [formData, setFormData] = useState({
    phoneNumber: '',
    primarySkill: '',
    secondarySkill: '',
    location: '',
    bio: '',
    portfolioLinks: '',
    instagram: '',
    twitter: ''
  });

  const skillOptions = [
    'Video Editing',
    'Motion Graphics',
    'Animation',
    'YouTube Thumbnail Design',
    'Video Ads Creation',
    'Branding',
    'Social Media Design',
    'Flyer / Poster / Billboard Design',
    'UI/UX Design',
    'Web Design',
    'Mobile App Design',
    'Photography',
    'Photo Editing',
    'Copywriting',
    'Content Writing',
    'Script Writing',
    'Social Media Content Strategy',
    'Caption Writing',
    'Creative Writing / Storytelling',
    'Social Media Management',
    'Content Creator',
    'Digital Marketing',
    'Music Production',
    'Voice Over'
  ];

  useEffect(() => {
    // Redirect if not authenticated
    if (!user) {
      navigate('/auth');
      return;
    }

    // If profile is already complete, redirect to dashboard
    if (user.profileComplete) {
      navigate('/profile');
      return;
    }

    // Pre-fill existing data
    if (user) {
      setFormData(prev => ({
        ...prev,
        phoneNumber: user.phoneNumber || '',
        primarySkill: user.primarySkill || '',
        secondarySkill: user.secondarySkill || '',
        location: user.location || '',
        bio: user.bio || '',
        portfolioLinks: user.portfolioLinks?.join(', ') || '',
        instagram: user.instagram || '',
        twitter: user.twitter || ''
      }));
    }
  }, [user, navigate]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      const token = localStorage.getItem('kre8_token');
      
      // Convert portfolio links string to array
      const portfolioArray = formData.portfolioLinks
        .split(',')
        .map(link => link.trim())
        .filter(link => link.length > 0);

      const updateData = {
        ...formData,
        portfolioLinks: portfolioArray,
        profileComplete: true
      };

      const response = await fetch(buildApiUrl('/users/profile'), {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(updateData)
      });

      const data = await response.json();

      if (response.ok) {
        toast.success('Profile completed successfully!');
        await refreshProfile();
        navigate('/profile');
      } else {
        toast.error(data.message || 'Failed to update profile');
      }
    } catch (error) {
      toast.error('An error occurred. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSkip = () => {
    toast.info('You can complete your profile later');
    navigate('/profile');
  };

  return (
    <div className="complete-profile-page">
      <div className="complete-profile-container">
        <div className="complete-profile-header">
          <h1 className="complete-profile-heading">Complete Your Profile</h1>
          <p className="complete-profile-subtext">
            Finish setting up your account to unlock all features and start finding opportunities.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="complete-profile-form">
          <div className="form-row">
            <div className="form-group">
              <label htmlFor="phoneNumber">Phone Number</label>
              <input
                type="tel"
                id="phoneNumber"
                name="phoneNumber"
                value={formData.phoneNumber}
                onChange={handleChange}
                placeholder="+234 800 000 0000"
                className="profile-input"
              />
            </div>

            <div className="form-group">
              <label htmlFor="location">Location</label>
              <input
                type="text"
                id="location"
                name="location"
                value={formData.location}
                onChange={handleChange}
                placeholder="Lagos, Nigeria"
                className="profile-input"
              />
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label htmlFor="primarySkill">Primary Skill</label>
              <select
                id="primarySkill"
                name="primarySkill"
                value={formData.primarySkill}
                onChange={handleChange}
                required
                className="profile-input profile-select"
              >
                <option value="">Select your primary skill</option>
                {skillOptions.map(skill => (
                  <option key={skill} value={skill}>{skill}</option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label htmlFor="secondarySkill">Secondary Skill</label>
              <select
                id="secondarySkill"
                name="secondarySkill"
                value={formData.secondarySkill}
                onChange={handleChange}
                required
                className="profile-input profile-select"
              >
                <option value="">Select your secondary skill</option>
                {skillOptions.map(skill => (
                  <option key={skill} value={skill}>{skill}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="bio">Bio</label>
            <textarea
              id="bio"
              name="bio"
              value={formData.bio}
              onChange={handleChange}
              placeholder="Tell us about yourself and your experience..."
              rows="4"
              className="profile-input profile-textarea"
            />
          </div>

          <div className="form-group">
            <label htmlFor="portfolioLinks">Portfolio Links (comma separated)</label>
            <input
              type="text"
              id="portfolioLinks"
              name="portfolioLinks"
              value={formData.portfolioLinks}
              onChange={handleChange}
              placeholder="https://portfolio.com, https://behance.net/yourwork"
              className="profile-input"
            />
          </div>

          <div className="form-row">
            <div className="form-group">
              <label htmlFor="instagram">Instagram</label>
              <input
                type="text"
                id="instagram"
                name="instagram"
                value={formData.instagram}
                onChange={handleChange}
                placeholder="@username"
                className="profile-input"
              />
            </div>

            <div className="form-group">
              <label htmlFor="twitter">X (Twitter)</label>
              <input
                type="text"
                id="twitter"
                name="twitter"
                value={formData.twitter}
                onChange={handleChange}
                placeholder="@username"
                className="profile-input"
              />
            </div>
          </div>

          <div className="form-actions">
            <button
              type="button"
              className="btn-secondary"
              onClick={handleSkip}
              disabled={isLoading}
            >
              Skip for now
            </button>
            <button
              type="submit"
              className="btn-primary"
              disabled={isLoading}
            >
              {isLoading ? 'Saving...' : 'Finish'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default CompleteProfile;