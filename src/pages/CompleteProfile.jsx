import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { toast } from 'react-toastify';
import { useUser } from '../context/UserContext';
import { buildApiUrl } from '../utils/api';
import './CompleteProfile.css';

const CompleteProfile = () => {
  const navigate = useNavigate();
  const { type } = useParams();
  const { user, refreshProfile } = useUser();
  const [isLoading, setIsLoading] = useState(false);
  
  const [formData, setFormData] = useState({
    // Freelancer fields
    phoneNumber: '',
    primarySkill: '',
    secondarySkill: '',
    location: '',
    bio: '',
    portfolioLinks: '',
    instagram: '',
    twitter: '',
    // Company fields
    companyName: '',
    industry: '',
    companySize: '',
    website: '',
    companyDescription: ''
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

  const industryOptions = [
    'Technology',
    'Marketing & Advertising',
    'Media & Entertainment',
    'E-commerce',
    'Finance',
    'Healthcare',
    'Education',
    'Consulting',
    'Real Estate',
    'Manufacturing',
    'Nonprofit',
    'Other'
  ];

  const companySizeOptions = [
    '1-10 employees',
    '11-50 employees',
    '51-200 employees',
    '201-500 employees',
    '500+ employees'
  ];

  useEffect(() => {
    // Redirect if not authenticated
    if (!user) {
      navigate('/auth');
      return;
    }

    // If no type specified, redirect to choose type
    if (!type || (type !== 'freelancer' && type !== 'company')) {
      navigate('/choose-type');
      return;
    }

    // If profile is already complete, redirect to dashboard
    if (user.profileComplete) {
      navigate('/profile');
      return;
    }

    // Pre-fill existing data based on account type
    if (user) {
      if (type === 'freelancer') {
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
      } else if (type === 'company') {
        setFormData(prev => ({
          ...prev,
          companyName: user.company?.companyName || user.fullName || '',
          industry: user.company?.industry || '',
          companySize: user.company?.companySize || '',
          website: user.company?.website || '',
          companyDescription: user.company?.description || user.bio || '',
          location: user.company?.location || user.location || ''
        }));
      }
    }
  }, [user, navigate, type]);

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
      
      let updateData = {
        profileComplete: true
      };

      if (type === 'freelancer') {
        // Convert portfolio links string to array
        const portfolioArray = formData.portfolioLinks
          .split(',')
          .map(link => link.trim())
          .filter(link => link.length > 0);

        updateData = {
          ...updateData,
          phoneNumber: formData.phoneNumber,
          primarySkill: formData.primarySkill,
          secondarySkill: formData.secondarySkill,
          location: formData.location,
          bio: formData.bio,
          portfolioLinks: portfolioArray,
          instagram: formData.instagram,
          twitter: formData.twitter
        };
      } else if (type === 'company') {
        updateData = {
          ...updateData,
          fullName: formData.companyName,
          location: formData.location,
          bio: formData.companyDescription,
          companyDescription: formData.companyDescription,
          companyWebsite: formData.website,
          companyIndustry: formData.industry,
          companySize: formData.companySize,
          companyLocation: formData.location
        };
      }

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
          <h1 className="complete-profile-heading">
            {type === 'freelancer' ? 'Complete Your Freelancer Profile' : 'Complete Your Company Profile'}
          </h1>
          <p className="complete-profile-subtext">
            {type === 'freelancer' 
              ? 'Finish setting up your freelancer profile to start finding opportunities.'
              : 'Finish setting up your company profile to start hiring talent.'}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="complete-profile-form">
          {type === 'freelancer' ? (
            <>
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
                  <label htmlFor="primarySkill">Primary Skill *</label>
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
            </>
          ) : (
            <>
              <div className="form-group">
                <label htmlFor="companyName">Company Name *</label>
                <input
                  type="text"
                  id="companyName"
                  name="companyName"
                  value={formData.companyName}
                  onChange={handleChange}
                  placeholder="Your Company Name"
                  required
                  className="profile-input"
                />
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label htmlFor="industry">Industry</label>
                  <select
                    id="industry"
                    name="industry"
                    value={formData.industry}
                    onChange={handleChange}
                    className="profile-input profile-select"
                  >
                    <option value="">Select your industry</option>
                    {industryOptions.map(industry => (
                      <option key={industry} value={industry}>{industry}</option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label htmlFor="companySize">Company Size</label>
                  <select
                    id="companySize"
                    name="companySize"
                    value={formData.companySize}
                    onChange={handleChange}
                    className="profile-input profile-select"
                  >
                    <option value="">Select company size</option>
                    {companySizeOptions.map(size => (
                      <option key={size} value={size}>{size}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="form-group">
                <label htmlFor="website">Website</label>
                <input
                  type="url"
                  id="website"
                  name="website"
                  value={formData.website}
                  onChange={handleChange}
                  placeholder="https://yourcompany.com"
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

              <div className="form-group">
                <label htmlFor="companyDescription">About the Company</label>
                <textarea
                  id="companyDescription"
                  name="companyDescription"
                  value={formData.companyDescription}
                  onChange={handleChange}
                  placeholder="Tell us about your company and what you're looking for..."
                  rows="4"
                  className="profile-input profile-textarea"
                />
              </div>
            </>
          )}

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