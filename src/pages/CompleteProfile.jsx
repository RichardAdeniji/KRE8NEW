import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { toast } from 'react-toastify';
import { useUser } from '../context/UserContext';
import { buildApiUrl } from '../utils/api';
import { consumeAuthNext } from '../utils/authRedirect';
import { normalizeSocialHandle } from '../utils/helpers';
import './CompleteProfile.css';

const CompleteProfile = () => {
  const navigate = useNavigate();
  const { type } = useParams();
  const { user, refreshProfile } = useUser();
  const [isLoading, setIsLoading] = useState(false);

  const [formData, setFormData] = useState({
    phoneNumber: '',
    location: '',
    bio: '',
    portfolioLinks: '',
    instagram: '',
    twitter: '',
    facebook: '',
    linkedin: '',
    tiktok: ''
  });

  useEffect(() => {
    if (!user) {
      navigate('/auth');
      return;
    }

    if (type === 'company') {
      navigate('/', { replace: true });
      return;
    }

    if (type !== 'freelancer') {
      navigate('/choose-type');
      return;
    }

    const hasBio = String(user.bio || user.companyDescription || user.company?.description || '').trim();
    if (user.profileComplete && hasBio) {
      navigate('/profile');
      return;
    }

    if (type === 'freelancer') {
      setFormData(prev => ({
        ...prev,
        phoneNumber: user.phoneNumber || '',
        location: user.location || '',
        bio: user.bio || '',
        portfolioLinks: (() => {
          const raw = user.portfolioLinks;
          if (!raw) return '';
          if (Array.isArray(raw)) return raw.join(', ');
          if (typeof raw === 'string') {
            try {
              const parsed = JSON.parse(raw);
              return Array.isArray(parsed) ? parsed.join(', ') : raw;
            } catch {
              return raw;
            }
          }
          return '';
        })(),
        instagram: user.instagram || '',
        twitter: user.twitter || '',
        facebook: user.facebook || '',
        linkedin: user.linkedin || '',
        tiktok: user.tiktok || ''
      }));
    }
  }, [user, navigate, type]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const desc = formData.bio;
    if (!String(desc || '').trim() || String(desc).trim().length < 20) {
      toast.error('Please add a short description (at least 20 characters).');
      return;
    }
    setIsLoading(true);

    try {
      const token = localStorage.getItem('kre8_token');
      let updateData = { profileComplete: true };

      if (type === 'freelancer') {
        const portfolioArray = formData.portfolioLinks.split(',').map(link => link.trim()).filter(link => link.length > 0);
        updateData = {
          ...updateData,
          phoneNumber: formData.phoneNumber,
          location: formData.location,
          bio: formData.bio,
          portfolioLinks: JSON.stringify(portfolioArray),
          instagram: normalizeSocialHandle(formData.instagram),
          twitter: normalizeSocialHandle(formData.twitter),
          facebook: formData.facebook,
          linkedin: formData.linkedin,
          tiktok: normalizeSocialHandle(formData.tiktok)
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
        navigate(consumeAuthNext() || '/profile');
      } else {
        toast.error(data.message || 'Failed to update profile');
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
          <h1 className="complete-profile-heading">Complete your profile</h1>
          <p className="complete-profile-subtext">
            Add a short bio so people know what you create.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="complete-profile-form">
          <>
            <div className="form-row">
                <div className="form-group">
                  <label htmlFor="phoneNumber">Phone Number</label>
                  <input type="tel" id="phoneNumber" name="phoneNumber" value={formData.phoneNumber} onChange={handleChange} placeholder="+234 800 000 0000" className="profile-input" />
                </div>
                <div className="form-group">
                  <label htmlFor="location">Location</label>
                  <input type="text" id="location" name="location" value={formData.location} onChange={handleChange} placeholder="Lagos, Nigeria" className="profile-input" />
                </div>
              </div>
              <div className="form-group">
                <label htmlFor="bio">Bio *</label>
                <textarea id="bio" name="bio" value={formData.bio} onChange={handleChange} placeholder="Tell us about yourself and your experience..." rows="4" required minLength={20} className="profile-input profile-textarea" />
              </div>
              <div className="form-group">
                <label htmlFor="portfolioLinks">Portfolio Links (comma separated)</label>
                <input type="text" id="portfolioLinks" name="portfolioLinks" value={formData.portfolioLinks} onChange={handleChange} placeholder="https://portfolio.com, https://behance.net/yourwork" className="profile-input" />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label htmlFor="instagram">Instagram</label>
                  <input type="text" id="instagram" name="instagram" value={formData.instagram} onChange={handleChange} placeholder="@username" className="profile-input" />
                </div>
                <div className="form-group">
                  <label htmlFor="twitter">X (Twitter)</label>
                  <input type="text" id="twitter" name="twitter" value={formData.twitter} onChange={handleChange} placeholder="@username" className="profile-input" />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label htmlFor="tiktok">TikTok</label>
                  <input type="text" id="tiktok" name="tiktok" value={formData.tiktok} onChange={handleChange} placeholder="@username" className="profile-input" />
                </div>
                <div className="form-group">
                  <label htmlFor="facebook">Facebook</label>
                  <input type="url" id="facebook" name="facebook" value={formData.facebook} onChange={handleChange} placeholder="facebook.com/username or URL" className="profile-input" />
                </div>
              </div>
              <div className="form-group">
                <label htmlFor="linkedin">LinkedIn</label>
                <input type="url" id="linkedin" name="linkedin" value={formData.linkedin} onChange={handleChange} placeholder="linkedin.com/in/username or URL" className="profile-input" />
              </div>
          </>
          <div className="form-actions">
            <button type="submit" className="btn-primary" disabled={isLoading}>
              {isLoading ? 'Saving...' : 'Finish'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default CompleteProfile;
