import React, { useState, useEffect } from 'react';
import { toast } from 'react-toastify';
import { useUser } from '../context/UserContext';
import { buildApiUrl } from '../utils/api';
import { normalizeSocialHandle, normalizeUserFields } from '../utils/helpers';
import LocationDropdown from './LocationDropdown';
import './EditProfileModal.css';

// onUpdateProfile saves on the caller's behalf (admin editing someone else).
// onProfileUpdate only tells the page what changed.
const EditProfileModal = ({ isOpen, onClose, user, onUpdateProfile, onProfileUpdate }) => {
  const { updateProfile, setUser } = useUser();

  const applyOwnChange = (changes) => {
    setUser((current) => (current ? { ...current, ...changes } : current));
    if (onProfileUpdate) onProfileUpdate(changes);
  };

  const [formData, setFormData] = useState({
    fullName: '',
    phoneNumber: '',
    location: 'Lagos, Nigeria',
    bio: '',
    instagram: '',
    twitter: '',
    facebook: '',
    linkedin: '',
    tiktok: '',
    companyDescription: '',
    companyWebsite: '',
    companyIndustry: '',
    companySize: '',
    companyLocation: ''
  });

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [avatarPreview, setAvatarPreview] = useState(null);
  const [isUploadingAvatar, setIsUploadingAvatar] = useState(false);

  useEffect(() => {
    if (user) {
      const companyDescription = user.company?.description || user.companyDescription || user.bio || '';

      setFormData({
        fullName: user.fullName || '',
        phoneNumber: user.phoneNumber || '',
        location: user.location || 'Lagos, Nigeria',
        bio: user.userType === 'company' ? companyDescription : (user.bio || ''),
        instagram: user.instagram || '',
        twitter: user.twitter || '',
        facebook: user.facebook || '',
        linkedin: user.linkedin || '',
        tiktok: user.tiktok || '',
        companyDescription: companyDescription,
        companyWebsite: user.company?.website || user.companyWebsite || '',
        companyIndustry: user.company?.industry || user.companyIndustry || '',
        companySize: user.company?.companySize || user.companySize || '',
        companyLocation: user.company?.location || user.companyLocation || ''
      });

      if (user.profilePicture) {
        setAvatarPreview(user.profilePicture.startsWith('http') ? user.profilePicture : buildApiUrl(user.profilePicture));
      } else {
        setAvatarPreview(null);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user && user.id]);

  const handleAvatarChange = async (e) => {
    const file = e.target.files[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        toast.error('File size must be less than 5MB');
        return;
      }

      if (!file.type.startsWith('image/')) {
        toast.error('Only image files are allowed');
        return;
      }

      const reader = new FileReader();
      reader.onloadend = () => {
        setAvatarPreview(reader.result);
      };
      reader.readAsDataURL(file);

      setIsUploadingAvatar(true);
      const loadingToast = toast.loading('Uploading avatar...');

      try {
        const uploadData = new FormData();
        uploadData.append('avatar', file);

        const token = localStorage.getItem('kre8_token');
        const response = await fetch(buildApiUrl('/users/avatar'), {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${token}`
          },
          body: uploadData
        });

        const data = await response.json();
        toast.dismiss(loadingToast);

        if (data.success) {
          toast.success('Avatar uploaded successfully!');
          setAvatarPreview(buildApiUrl(data.avatarUrl));
          if (onUpdateProfile) {
            await onUpdateProfile({ profilePicture: data.avatarUrl });
          } else {
            applyOwnChange({ profilePicture: data.avatarUrl });
          }
        } else {
          toast.error(data.message || 'Failed to upload avatar');
          if (user?.profilePicture) {
            setAvatarPreview(user.profilePicture.startsWith('http') ? user.profilePicture : buildApiUrl(user.profilePicture));
          } else {
            setAvatarPreview(null);
          }
        }
      } catch (error) {
        console.error('Avatar upload error:', error);
        toast.dismiss(loadingToast);
        toast.error('Network error. Failed to upload avatar.');
        if (user?.profilePicture) {
          setAvatarPreview(user.profilePicture.startsWith('http') ? user.profilePicture : buildApiUrl(user.profilePicture));
        } else {
          setAvatarPreview(null);
        }
      } finally {
        setIsUploadingAvatar(false);
      }
    }
  };

  const handleAvatarDelete = async () => {
    const loadingToast = toast.loading('Removing avatar...');

    try {
      const token = localStorage.getItem('kre8_token');
      const response = await fetch(buildApiUrl('/users/avatar'), {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      const data = await response.json();
      toast.dismiss(loadingToast);

      if (data.success) {
        toast.success('Avatar removed successfully!');
        setAvatarPreview(null);
        if (onUpdateProfile) {
          await onUpdateProfile({ profilePicture: null });
        } else {
          applyOwnChange({ profilePicture: null });
        }
      } else {
        toast.error(data.message || 'Failed to remove avatar');
      }
    } catch (error) {
      console.error('Avatar deletion error:', error);
      toast.dismiss(loadingToast);
      toast.error('Network error. Failed to remove avatar.');
    }
  };

  if (!isOpen) {
    return null;
  }

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => {
      const updates = { [name]: value };
      if (user?.userType === 'company' && name === 'companyDescription') {
        updates.bio = value;
      }
      return { ...prev, ...updates };
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    const loadingToast = toast.loading('Updating profile...');

    try {
      const normalizedInstagram = normalizeSocialHandle(formData.instagram);
      const normalizedTwitter = normalizeSocialHandle(formData.twitter);
      const normalizedTikTok = normalizeSocialHandle(formData.tiktok);
      let dataToSend;
      if (user?.userType === 'company') {
        dataToSend = {
          fullName: formData.fullName,
          phoneNumber: formData.phoneNumber,
          location: formData.location,
          bio: formData.companyDescription,
          companyDescription: formData.companyDescription,
          companyWebsite: formData.companyWebsite,
          companyIndustry: formData.companyIndustry,
          companySize: formData.companySize,
          companyLocation: formData.companyLocation,
          instagram: normalizedInstagram,
          twitter: normalizedTwitter,
          facebook: formData.facebook,
          linkedin: formData.linkedin,
          tiktok: normalizedTikTok
        };
      } else {
        dataToSend = {
          fullName: formData.fullName,
          phoneNumber: formData.phoneNumber,
          location: formData.location,
          bio: formData.bio,
          instagram: normalizedInstagram,
          twitter: normalizedTwitter,
          facebook: formData.facebook,
          linkedin: formData.linkedin,
          tiktok: normalizedTikTok
        };
      }

      let result;
      if (onUpdateProfile) {
        result = await onUpdateProfile(dataToSend);
      } else {
        result = await updateProfile(dataToSend);
      }

      toast.dismiss(loadingToast);

      if (result.success) {
        toast.success('Profile updated successfully!');
        if (!onUpdateProfile && onProfileUpdate) {
          onProfileUpdate(normalizeUserFields(result.user));
        }
        onClose();
      } else {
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

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>{user?.userType === 'company' ? 'Edit Company Profile' : 'Edit Profile'}</h2>
          <button className="modal-close" onClick={onClose}>
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <line x1="18" y1="6" x2="6" y2="18"/>
              <line x1="6" y1="6" x2="18" y2="18"/>
            </svg>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="edit-profile-form">
          <div className="form-scroll">
            {/* Picture uploads always change the signed-in account, so hide them for other users */}
            {!onUpdateProfile && (
              <div className="form-section">
                <h3 className="section-title">Profile Picture</h3>
                <div className="avatar-upload-section">
                  <div className="avatar-preview-container">
                    {avatarPreview ? (
                      <img src={avatarPreview} alt="Avatar preview" className="avatar-preview-image" />
                    ) : (
                      <div className="avatar-preview-placeholder">
                        <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/>
                          <circle cx="12" cy="7" r="4"/>
                        </svg>
                        <span>No avatar</span>
                      </div>
                    )}
                  </div>
                  <div className="avatar-upload-actions">
                    <input type="file" id="avatar-upload" accept="image/*" onChange={handleAvatarChange} disabled={isUploadingAvatar} style={{ display: 'none' }} />
                    <label htmlFor="avatar-upload" className="btn-upload-avatar" style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', padding: '0.5rem 1rem', background: 'var(--color-primary, #00ff88)', color: 'var(--color-black, #000000)', border: 'none', borderRadius: 'var(--radius-base, 6px)', fontSize: '0.85rem', fontWeight: 600, cursor: isUploadingAvatar ? 'not-allowed' : 'pointer', opacity: isUploadingAvatar ? 0.6 : 1 }}>
                      {isUploadingAvatar ? 'Uploading...' : 'Choose Image'}
                    </label>
                    {avatarPreview && !isUploadingAvatar && (
                      <button type="button" onClick={handleAvatarDelete} className="btn-remove-avatar" style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', padding: '0.5rem 1rem', background: 'transparent', color: 'var(--color-secondary, #ef4444)', border: '1px solid var(--color-secondary, #ef4444)', borderRadius: 'var(--radius-base, 6px)', fontSize: '0.85rem', fontWeight: 600, cursor: 'pointer' }}>
                        Remove Avatar
                      </button>
                    )}
                  </div>
                  <small style={{ color: 'var(--text-muted, #6b7280)', fontSize: '0.75rem', marginTop: '0.5rem', display: 'block' }}>
                    Image uploads automatically when selected. Accepted formats: JPG, PNG, GIF, WebP. Max size: 5MB
                  </small>
                </div>
              </div>
            )}

            <div className="form-section">
              <h3 className="section-title">Basic Information</h3>
              <div className="form-group">
                <label htmlFor="fullName">Full Name</label>
                <input type="text" id="fullName" name="fullName" value={formData.fullName} onChange={handleChange} required />
              </div>
              <div className="form-group">
                <label htmlFor="phoneNumber">Phone Number</label>
                <input type="tel" id="phoneNumber" name="phoneNumber" value={formData.phoneNumber} onChange={handleChange} required />
              </div>
              {user?.userType !== 'company' && (
                <LocationDropdown name="location" label="Location" value={formData.location} onChange={handleChange} placeholder="Select your state" />
              )}
            </div>

            <div className="form-section">
              <h3 className="section-title">{user?.userType === 'company' ? 'About Company' : 'About Me'}</h3>
              <div className="form-group">
                <label htmlFor={user?.userType === 'company' ? 'companyDescription' : 'bio'}>
                  {user?.userType === 'company' ? 'Company Description' : 'Bio'}
                </label>
                <textarea
                  id={user?.userType === 'company' ? 'companyDescription' : 'bio'}
                  name={user?.userType === 'company' ? 'companyDescription' : 'bio'}
                  value={user?.userType === 'company' ? formData.companyDescription : formData.bio}
                  onChange={handleChange}
                  rows="4"
                  placeholder={user?.userType === 'company' ? 'Tell us about your company and what makes you unique...' : 'Tell us about yourself...'}
                />
              </div>
            </div>

            {user?.userType === 'company' && (
              <div className="form-section">
                <h3 className="section-title">Company Details</h3>
                <div className="form-group">
                  <label htmlFor="companyWebsite">Website</label>
                  <input type="text" id="companyWebsite" name="companyWebsite" value={formData.companyWebsite} onChange={handleChange} placeholder="www.yourcompany.com" />
                </div>
                <div className="form-group">
                  <label htmlFor="companyIndustry">Industry *</label>
                  <select id="companyIndustry" name="companyIndustry" value={formData.companyIndustry} onChange={handleChange} required>
                    <option value="">Select your industry</option>
                    <option value="Technology">Technology</option>
                    <option value="Media & Entertainment">Media & Entertainment</option>
                    <option value="Advertising & Marketing">Advertising & Marketing</option>
                    <option value="Agency">Agency</option>
                    <option value="Startup">Startup</option>
                    <option value="Corporate">Corporate</option>
                    <option value="E-commerce">E-commerce</option>
                    <option value="Education">Education</option>
                    <option value="Healthcare">Healthcare</option>
                    <option value="Finance">Finance</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
                <div className="form-group">
                  <label htmlFor="companySize">Company Size</label>
                  <select id="companySize" name="companySize" value={formData.companySize} onChange={handleChange}>
                    <option value="">Select size</option>
                    <option value="1-10">1-10</option>
                    <option value="11-50">11-50</option>
                    <option value="51-200">51-200</option>
                    <option value="201-500">201-500</option>
                    <option value="500+">500+</option>
                  </select>
                </div>
                <div className="form-group">
                  <label htmlFor="companyLocation">Company Location</label>
                  <input type="text" id="companyLocation" name="companyLocation" value={formData.companyLocation} onChange={handleChange} placeholder="City, Country" />
                </div>
              </div>
            )}

            <div className="form-section">
              <h3 className="section-title">Social Links</h3>
              <div className="form-group">
                <label htmlFor="instagram">Instagram Username</label>
                <div className="input-with-prefix">
                  <span className="input-prefix">@</span>
                  <input type="text" id="instagram" name="instagram" value={formData.instagram} onChange={handleChange} placeholder="username" />
                </div>
              </div>
              <div className="form-group">
                <label htmlFor="twitter">X (Twitter) Username</label>
                <div className="input-with-prefix">
                  <span className="input-prefix">@</span>
                  <input type="text" id="twitter" name="twitter" value={formData.twitter} onChange={handleChange} placeholder="username" />
                </div>
              </div>
              <div className="form-group">
                <label htmlFor="tiktok">TikTok Username</label>
                <div className="input-with-prefix">
                  <span className="input-prefix">@</span>
                  <input type="text" id="tiktok" name="tiktok" value={formData.tiktok} onChange={handleChange} placeholder="username" />
                </div>
              </div>
              <div className="form-group">
                <label htmlFor="facebook">Facebook Profile Link</label>
                <input type="url" id="facebook" name="facebook" value={formData.facebook} onChange={handleChange} placeholder="facebook.com/username or full URL" />
              </div>
              <div className="form-group">
                <label htmlFor="linkedin">LinkedIn Profile Link</label>
                <input type="url" id="linkedin" name="linkedin" value={formData.linkedin} onChange={handleChange} placeholder="linkedin.com/in/username or full URL" />
              </div>
            </div>
          </div>

          <div className="modal-footer">
            <button type="button" className="btn-cancel" onClick={onClose} disabled={isSubmitting}>Cancel</button>
            <button type="submit" className="btn-save" disabled={isSubmitting}>{isSubmitting ? 'Saving...' : 'Save Changes'}</button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default EditProfileModal;
