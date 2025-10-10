import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import Navbar from '../components/Navbar';
import '../styles/Onboarding.css';

const Onboarding = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    fullName: '',
    username: '',
    phoneNumber: '',
    userType: '',
    primarySkill: '',
    secondarySkill: '',
    agreeToTerms: false
  });

  useEffect(() => {
    // Get email from URL params if coming from Google auth
    const urlParams = new URLSearchParams(window.location.search);
    const email = urlParams.get('email');

    if (email) {
      setFormData(prev => ({ ...prev, email }));
    } else {
      // If no email in URL, user might have navigated directly
      navigate('/login');
    }
  }, [navigate]);

  const handleInputChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
  };

  const generateUsername = (fullName) => {
    return fullName
      .toLowerCase()
      .replace(/\s+/g, '')
      .replace(/[^a-z0-9]/g, '')
      .substring(0, 15);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!formData.agreeToTerms) {
      toast.error('Please agree to the terms and conditions');
      return;
    }

    setLoading(true);

    try {
      const response = await fetch('http://localhost:5000/api/auth/complete-profile', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(formData)
      });

      const data = await response.json();

      if (data.success) {
        localStorage.setItem('token', data.token);
        toast.success('Profile completed successfully!');
        navigate('/dashboard');
      } else {
        toast.error(data.message || 'Failed to complete profile');
      }
    } catch (error) {
      console.error('Complete profile error:', error);
      toast.error('Failed to complete profile. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  // Auto-generate username when full name changes
  useEffect(() => {
    if (formData.fullName && !formData.username) {
      setFormData(prev => ({
        ...prev,
        username: generateUsername(formData.fullName)
      }));
    }
  }, [formData.fullName, formData.username]);

  return (
    <div className="onboarding-page">
      <Navbar />

      <div className="onboarding-container">
        <div className="onboarding-card">
          <div className="onboarding-header">
            <h1>Complete Your Profile</h1>
            <p>Welcome! Just a few more details to get you started on KRE8.</p>
          </div>

          <form onSubmit={handleSubmit} className="onboarding-form">
            {/* Pre-filled email */}
            <div className="form-group">
              <label htmlFor="email">Email Address</label>
              <input
                type="email"
                id="email"
                value={formData.email || ''}
                disabled
                className="form-input disabled"
              />
              <small>Verified through Google</small>
            </div>

            {/* Full Name */}
            <div className="form-group">
              <label htmlFor="fullName">Full Name *</label>
              <input
                type="text"
                id="fullName"
                name="fullName"
                value={formData.fullName}
                onChange={handleInputChange}
                required
                className="form-input"
                placeholder="Enter your full name"
              />
            </div>

            {/* Username */}
            <div className="form-group">
              <label htmlFor="username">Username *</label>
              <input
                type="text"
                id="username"
                name="username"
                value={formData.username}
                onChange={handleInputChange}
                required
                className="form-input"
                placeholder="Choose a username"
              />
              <small>Your unique identifier on the platform</small>
            </div>

            {/* Phone Number */}
            <div className="form-group">
              <label htmlFor="phoneNumber">Phone Number *</label>
              <input
                type="tel"
                id="phoneNumber"
                name="phoneNumber"
                value={formData.phoneNumber}
                onChange={handleInputChange}
                required
                className="form-input"
                placeholder="Enter your phone number"
              />
            </div>

            {/* User Type */}
            <div className="form-group">
              <label>I am a: *</label>
              <div className="radio-group">
                <label className="radio-option">
                  <input
                    type="radio"
                    name="userType"
                    value="entrepreneur"
                    checked={formData.userType === 'entrepreneur'}
                    onChange={handleInputChange}
                    required
                  />
                  <span className="radio-label">Entrepreneur</span>
                  <small>Looking to hire professionals</small>
                </label>
                <label className="radio-option">
                  <input
                    type="radio"
                    name="userType"
                    value="professional"
                    checked={formData.userType === 'professional'}
                    onChange={handleInputChange}
                    required
                  />
                  <span className="radio-label">Professional</span>
                  <small>Offering services to entrepreneurs</small>
                </label>
              </div>
            </div>

            {/* Primary Skill */}
            <div className="form-group">
              <label htmlFor="primarySkill">Primary Skill *</label>
              <select
                id="primarySkill"
                name="primarySkill"
                value={formData.primarySkill}
                onChange={handleInputChange}
                required
                className="form-select"
              >
                <option value="">Select your primary skill</option>
                <option value="web-development">Web Development</option>
                <option value="mobile-development">Mobile Development</option>
                <option value="graphic-design">Graphic Design</option>
                <option value="ui-ux-design">UI/UX Design</option>
                <option value="digital-marketing">Digital Marketing</option>
                <option value="content-writing">Content Writing</option>
                <option value="seo">SEO</option>
                <option value="video-editing">Video Editing</option>
                <option value="data-analysis">Data Analysis</option>
                <option value="business-consulting">Business Consulting</option>
              </select>
            </div>

            {/* Secondary Skill */}
            <div className="form-group">
              <label htmlFor="secondarySkill">Secondary Skill (Optional)</label>
              <select
                id="secondarySkill"
                name="secondarySkill"
                value={formData.secondarySkill}
                onChange={handleInputChange}
                className="form-select"
              >
                <option value="">Select secondary skill (optional)</option>
                <option value="web-development">Web Development</option>
                <option value="mobile-development">Mobile Development</option>
                <option value="graphic-design">Graphic Design</option>
                <option value="ui-ux-design">UI/UX Design</option>
                <option value="digital-marketing">Digital Marketing</option>
                <option value="content-writing">Content Writing</option>
                <option value="seo">SEO</option>
                <option value="video-editing">Video Editing</option>
                <option value="data-analysis">Data Analysis</option>
                <option value="business-consulting">Business Consulting</option>
              </select>
            </div>

            {/* Terms Agreement */}
            <div className="form-group">
              <label className="checkbox-label">
                <input
                  type="checkbox"
                  name="agreeToTerms"
                  checked={formData.agreeToTerms}
                  onChange={handleInputChange}
                  required
                />
                <span className="checkmark"></span>
                I agree to the <a href="/terms" target="_blank">Terms and Conditions</a> and <a href="/privacy" target="_blank">Privacy Policy</a>
              </label>
            </div>

            <button
              type="submit"
              className="submit-btn"
              disabled={loading}
            >
              {loading ? 'Completing Profile...' : 'Complete Profile'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};

export default Onboarding;
