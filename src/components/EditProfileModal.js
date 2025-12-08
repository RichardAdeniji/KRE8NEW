import React, { useState } from 'react';
import { toast } from 'react-toastify';
import { useUser } from '../context/UserContext';
import './EditProfileModal.css';

const EditProfileModal = ({ isOpen, onClose, user }) => {
  const { updateProfile } = useUser();
  const [formData, setFormData] = useState({
    fullName: user.fullName || '',
    phoneNumber: user.phoneNumber || '',
    location: user.location || 'Lagos, Nigeria',
    bio: user.bio || '',
    hourlyRate: user.hourlyRate || '',
    primarySkill: user.primarySkill || '',
    secondarySkill: user.secondarySkill || '',
    additionalSkills: user.additionalSkills || '',
    instagram: user.instagram || '',
    twitter: user.twitter || '',
    portfolio: user.portfolio || '',
    // portfolioLinks: user.portfolioLinks || [], // Temporarily commented out during database setup
    availability: user.availability || 'available'
  });

  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  // Portfolio links management functions
  const addPortfolioLink = () => {
    setFormData(prev => ({
      ...prev,
      portfolioLinks: [...prev.portfolioLinks, {
        id: Date.now().toString(),
        title: '',
        url: '',
        type: 'website'
      }]
    }));
  };

  const updatePortfolioLink = (index, field, value) => {
    setFormData(prev => ({
      ...prev,
      portfolioLinks: prev.portfolioLinks.map((link, i) => 
        i === index ? { ...link, [field]: value } : link
      )
    }));
  };

  const removePortfolioLink = (index) => {
    setFormData(prev => ({
      ...prev,
      portfolioLinks: prev.portfolioLinks.filter((_, i) => i !== index)
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);

    const loadingToast = toast.loading('Updating profile...');

    try {
      const result = await updateProfile(formData);

      toast.dismiss(loadingToast);

      if (result.success) {
        toast.success('✅ Profile updated successfully!');
        setTimeout(() => {
          onClose();
          window.location.reload(); // Refresh to show updated data
        }, 1000);
      } else {
        console.error('Update failed:', result);
        toast.error(result.message || 'Failed to update profile. Please check the console for details.');
      }
    } catch (error) {
      console.error('Update error:', error);
      toast.dismiss(loadingToast);
      toast.error('Network error. Make sure the backend server is running.');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>Edit Profile</h2>
          <button className="modal-close" onClick={onClose}>
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <line x1="18" y1="6" x2="6" y2="18"/>
              <line x1="6" y1="6" x2="18" y2="18"/>
            </svg>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="edit-profile-form">
          <div className="form-scroll">
            {/* Basic Info */}
            <div className="form-section">
              <h3 className="section-title">Basic Information</h3>
              
              <div className="form-group">
                <label htmlFor="fullName">Full Name</label>
                <input
                  type="text"
                  id="fullName"
                  name="fullName"
                  value={formData.fullName}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="form-group">
                <label htmlFor="phoneNumber">Phone Number</label>
                <input
                  type="tel"
                  id="phoneNumber"
                  name="phoneNumber"
                  value={formData.phoneNumber}
                  onChange={handleChange}
                  required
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
                  placeholder="e.g., Lagos, Nigeria"
                />
              </div>

              <div className="form-group">
                <label htmlFor="availability">Availability Status</label>
                <select
                  id="availability"
                  name="availability"
                  value={formData.availability}
                  onChange={handleChange}
                >
                  <option value="available">Available</option>
                  <option value="busy">Busy</option>
                  <option value="unavailable">Unavailable</option>
                </select>
              </div>
            </div>

            {/* About */}
            <div className="form-section">
              <h3 className="section-title">About Me</h3>
              
              <div className="form-group">
                <label htmlFor="bio">Bio</label>
                <textarea
                  id="bio"
                  name="bio"
                  value={formData.bio}
                  onChange={handleChange}
                  rows="4"
                  placeholder="Tell us about yourself..."
                />
              </div>
            </div>

            {/* Skills */}
            <div className="form-section">
              <h3 className="section-title">Skills</h3>
              
              <div className="form-group">
                <label htmlFor="primarySkill">Primary Skill</label>
                <input
                  type="text"
                  id="primarySkill"
                  name="primarySkill"
                  value={formData.primarySkill}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="form-group">
                <label htmlFor="secondarySkill">Secondary Skill</label>
                <input
                  type="text"
                  id="secondarySkill"
                  name="secondarySkill"
                  value={formData.secondarySkill}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="form-group">
                <label htmlFor="additionalSkills">Additional Skills (comma-separated)</label>
                <input
                  type="text"
                  id="additionalSkills"
                  name="additionalSkills"
                  value={formData.additionalSkills}
                  onChange={handleChange}
                  placeholder="e.g., Figma, Photoshop, Illustrator"
                />
              </div>

              <div className="form-group">
                <label htmlFor="hourlyRate">Hourly Rate ($)</label>
                <input
                  type="number"
                  id="hourlyRate"
                  name="hourlyRate"
                  value={formData.hourlyRate}
                  onChange={handleChange}
                  placeholder="e.g., 45"
                  min="0"
                />
              </div>
            </div>

            {/* Social Links */}
            <div className="form-section">
              <h3 className="section-title">Social Links</h3>
              
              <div className="form-group">
                <label htmlFor="instagram">Instagram Username</label>
                <div className="input-with-prefix">
                  <span className="input-prefix">@</span>
                  <input
                    type="text"
                    id="instagram"
                    name="instagram"
                    value={formData.instagram}
                    onChange={handleChange}
                    placeholder="username"
                  />
                </div>
              </div>

              <div className="form-group">
                <label htmlFor="twitter">Twitter Username</label>
                <div className="input-with-prefix">
                  <span className="input-prefix">@</span>
                  <input
                    type="text"
                    id="twitter"
                    name="twitter"
                    value={formData.twitter}
                    onChange={handleChange}
                    placeholder="username"
                  />
                </div>
              </div>
            </div>

            {/* Portfolio */}
            <div className="form-section">
              <h3 className="section-title">Portfolio</h3>
              
              <div className="form-group">
                <label htmlFor="portfolio">Portfolio URL</label>
                <input
                  type="url"
                  id="portfolio"
                  name="portfolio"
                  value={formData.portfolio}
                  onChange={handleChange}
                  placeholder="https://yourportfolio.com"
                />
                <small style={{color: '#999', fontSize: '0.85rem', marginTop: '0.25rem', display: 'block'}}>
                  Multiple portfolio links feature coming soon! For now, add your main portfolio URL.
                </small>
              </div>
            </div>
          </div>

          <div className="modal-footer">
            <button type="button" className="btn-cancel" onClick={onClose} disabled={isSubmitting}>
              Cancel
            </button>
            <button type="submit" className="btn-save" disabled={isSubmitting}>
              {isSubmitting ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default EditProfileModal;
