import React, { useState, useEffect } from 'react';
import { toast } from 'react-toastify';
import { useUser } from '../context/UserContext';
import './EditProfileModal.css';

const EditProfileModal = ({ isOpen, onClose, user }) => {
  const { updateProfile } = useUser();
  
  const [formData, setFormData] = useState({
    fullName: '',
    phoneNumber: '',
    location: 'Lagos, Nigeria',
    bio: '',
    primarySkill: '',
    secondarySkill: '',
    additionalSkills: '',
    instagram: '',
    twitter: '',
    portfolio: '',
    portfolioLinks: [],
    profilePicture: ''
  });

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [hoveredVideo, setHoveredVideo] = useState(null);
  const [avatarPreview, setAvatarPreview] = useState(null);

  // Initialize form data when user prop changes
  useEffect(() => {
    console.log('EditProfileModal useEffect triggered', { user, isOpen });
    if (user) {
      setFormData({
        fullName: user.fullName || '',
        phoneNumber: user.phoneNumber || '',
        location: user.location || 'Lagos, Nigeria',
        bio: user.bio || '',
        primarySkill: user.primarySkill || '',
        secondarySkill: user.secondarySkill || '',
        additionalSkills: user.additionalSkills || '',
        instagram: user.instagram || '',
        twitter: user.twitter || '',
        portfolio: user.portfolio || '',
        portfolioLinks: user.portfolioLinks || [],
        profilePicture: user.profilePicture || ''
      });
      setAvatarPreview(user.profilePicture || null);
    }
  }, [user]);

  if (!isOpen) {
    console.log('EditProfileModal: isOpen is false, returning null');
    return null;
  }

  // Remove defensive check to allow modal to render even with missing user data
  console.log('EditProfileModal: rendering modal', { user, formData });

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  // Avatar upload handlers
  const handleAvatarChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      // Enhanced validation
      const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp'];
      
      // Validate file type
      if (!allowedTypes.includes(file.type)) {
        toast.error('Only JPEG, PNG, GIF, and WebP images are allowed');
        return;
      }

      // Validate file size (5MB limit)
      if (file.size > 5 * 1024 * 1024) {
        toast.error('File size must be less than 5MB');
        return;
      }

      // Validate file name length
      if (file.name.length > 255) {
        toast.error('File name is too long');
        return;
      }

      // Create preview with validation
      const reader = new FileReader();
      reader.onload = (e) => {
        const dataUrl = e.target.result;
        
        // Additional validation: check if the data URL is valid
        if (!dataUrl.startsWith('data:image/')) {
          toast.error('Invalid image file');
          return;
        }
        
        setAvatarPreview(dataUrl);
        setFormData(prev => ({
          ...prev,
          profilePicture: dataUrl
        }));
        
        toast.success('Avatar preview loaded');
      };
      
      reader.onerror = () => {
        toast.error('Failed to read image file');
      };
      
      reader.readAsDataURL(file);
    }
  };

  const removeAvatar = () => {
    setAvatarPreview(null);
    setFormData(prev => ({
      ...prev,
      profilePicture: ''
    }));
    // Reset file input
    document.getElementById('avatar').value = '';
  };

  // Portfolio links management functions
  const addPortfolioLink = () => {
    setFormData(prev => ({
      ...prev,
      portfolioLinks: [...prev.portfolioLinks, {
        id: Date.now().toString(),
        title: '',
        url: '',
        description: '',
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

  // Extract YouTube video ID from URL
  const getYouTubeVideoId = (url) => {
    if (!url) return null;
    
    const patterns = [
      /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([^&\n?#]+)/,
      /youtube\.com\/watch\?.*v=([^&\n?#]+)/
    ];
    
    for (const pattern of patterns) {
      const match = url.match(pattern);
      if (match) return match[1];
    }
    
    return null;
  };

  // Generate YouTube thumbnail URL
  const getYouTubeThumbnail = (videoId) => {
    return `https://img.youtube.com/vi/${videoId}/hqdefault.jpg`;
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
              
              {/* Avatar Upload */}
              <div className="form-group avatar-upload-group">
                <label>Profile Picture</label>
                <div className="avatar-upload-container">
                  <div className="avatar-preview">
                    {avatarPreview ? (
                      <img src={avatarPreview} alt="Avatar preview" className="avatar-preview-image" />
                    ) : (
                      <div className="avatar-preview-placeholder">
                        <svg width="40" height="40" viewBox="0 0 24 24" fill="currentColor">
                          <path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"/>
                        </svg>
                        <span>No avatar</span>
                      </div>
                    )}
                  </div>
                  <div className="avatar-upload-controls">
                    <input
                      type="file"
                      id="avatar"
                      accept="image/*"
                      onChange={handleAvatarChange}
                      className="avatar-input"
                    />
                    <label htmlFor="avatar" className="avatar-upload-btn">
                      Choose File
                    </label>
                    {avatarPreview && (
                      <button
                        type="button"
                        onClick={removeAvatar}
                        className="avatar-remove-btn"
                      >
                        Remove
                      </button>
                    )}
                  </div>
                </div>
              </div>
              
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
              <h3 className="section-title">Portfolio Links</h3>
              
              {/* Legacy single portfolio URL field */}
              <div className="form-group">
                <label htmlFor="portfolio">Main Portfolio URL</label>
                <input
                  type="url"
                  id="portfolio"
                  name="portfolio"
                  value={formData.portfolio}
                  onChange={handleChange}
                  placeholder="https://yourportfolio.com"
                />
                <small style={{color: '#999', fontSize: '0.85rem', marginTop: '0.25rem', display: 'block'}}>
                  Your primary portfolio website (optional)
                </small>
              </div>

              {/* Multiple portfolio links */}
              <div className="portfolio-links-manager">
                <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem'}}>
                  <label style={{margin: 0, fontWeight: 600}}>Additional Portfolio Items</label>
                  <button
                    type="button"
                    onClick={addPortfolioLink}
                    className="btn-add-link"
                    style={{
                      background: '#00ff88',
                      color: '#000',
                      border: 'none',
                      padding: '0.5rem 1rem',
                      borderRadius: '6px',
                      fontSize: '0.85rem',
                      fontWeight: 600,
                      cursor: 'pointer',
                      transition: 'all 0.2s ease'
                    }}
                    onMouseOver={(e) => {
                      e.target.style.background = '#00cc6a';
                      e.target.style.transform = 'translateY(-1px)';
                    }}
                    onMouseOut={(e) => {
                      e.target.style.background = '#00ff88';
                      e.target.style.transform = 'translateY(0)';
                    }}
                  >
                    + Add Link
                  </button>
                </div>

                {formData.portfolioLinks.map((link, index) => (
                  <div key={link.id || index} className="portfolio-link-item" style={{
                    background: '#1a1a1a',
                    border: '1px solid #2a2a2a',
                    borderRadius: '8px',
                    padding: '1rem',
                    marginBottom: '0.75rem'
                  }}>
                    <div style={{display: 'flex', gap: '0.75rem', marginBottom: '0.75rem'}}>
                      <div style={{flex: 1}}>
                        <input
                          type="text"
                          placeholder="Title (e.g., Behance Profile, Project X)"
                          value={link.title}
                          onChange={(e) => updatePortfolioLink(index, 'title', e.target.value)}
                          style={{
                            width: '100%',
                            padding: '0.5rem',
                            background: '#252525',
                            border: '1px solid #3a3a3a',
                            borderRadius: '4px',
                            color: '#fff',
                            fontSize: '0.9rem'
                          }}
                        />
                      </div>
                      <div style={{flex: 1}}>
                        <div style={{position: 'relative'}}>
                          <input
                            type="url"
                            placeholder="URL (e.g., https://instagram.com/p/ABC123)"
                            value={link.url}
                            onChange={(e) => updatePortfolioLink(index, 'url', e.target.value)}
                            onMouseEnter={() => {
                              if (link.type === 'youtube' && getYouTubeVideoId(link.url)) {
                                setHoveredVideo(getYouTubeVideoId(link.url));
                              }
                            }}
                            onMouseLeave={() => setHoveredVideo(null)}
                            style={{
                              width: '100%',
                              padding: '0.5rem',
                              background: '#252525',
                              border: '1px solid #3a3a3a',
                              borderRadius: '4px',
                              color: '#fff',
                              fontSize: '0.9rem'
                            }}
                          />
                          
                          {/* YouTube preview on hover */}
                          {hoveredVideo === getYouTubeVideoId(link.url) && link.type === 'youtube' && (
                            <div style={{
                              position: 'absolute',
                              top: '100%',
                              left: 0,
                              right: 0,
                              zIndex: 1000,
                              marginTop: '0.5rem',
                              background: '#000',
                              border: '2px solid #00ff88',
                              borderRadius: '8px',
                              overflow: 'hidden',
                              boxShadow: '0 8px 32px rgba(0, 255, 136, 0.3)'
                            }}>
                              <div style={{aspectRatio: '16/9'}}>
                                <img
                                  src={getYouTubeThumbnail(hoveredVideo)}
                                  alt="YouTube video preview"
                                  style={{
                                    width: '100%',
                                    height: '100%',
                                    objectFit: 'cover'
                                  }}
                                  onError={(e) => {
                                    e.target.style.display = 'none';
                                  }}
                                />
                                <div style={{
                                  position: 'absolute',
                                  top: '50%',
                                  left: '50%',
                                  transform: 'translate(-50%, -50%)',
                                  width: '60px',
                                  height: '40px',
                                  background: 'rgba(255, 255, 255, 0.9)',
                                  borderRadius: '8px',
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'center'
                                }}>
                                  <svg width="24" height="24" viewBox="0 0 24 24" fill="#000">
                                    <path d="M8 5v14l11-7z"/>
                                  </svg>
                                </div>
                              </div>
                              <div style={{
                                padding: '0.5rem',
                                background: 'rgba(0, 0, 0, 0.8)',
                                color: '#fff',
                                fontSize: '0.8rem',
                                textAlign: 'center'
                              }}>
                                YouTube Preview - Hover to see thumbnail
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                    
                    {/* Description field */}
                    <div style={{marginBottom: '0.75rem'}}>
                      <textarea
                        placeholder="Description (max 100 characters)"
                        value={link.description || ''}
                        onChange={(e) => {
                          if (e.target.value.length <= 100) {
                            updatePortfolioLink(index, 'description', e.target.value);
                          }
                        }}
                        maxLength={100}
                        style={{
                          width: '100%',
                          padding: '0.5rem',
                          background: '#252525',
                          border: '1px solid #3a3a3a',
                          borderRadius: '4px',
                          color: '#fff',
                          fontSize: '0.9rem',
                          minHeight: '60px',
                          resize: 'vertical'
                        }}
                      />
                      <div style={{
                        textAlign: 'right',
                        fontSize: '0.75rem',
                        color: '#999',
                        marginTop: '0.25rem'
                      }}>
                        {(link.description || '').length}/100
                      </div>
                    </div>
                    
                    <div style={{display: 'flex', gap: '0.5rem', alignItems: 'center'}}>
                      <select
                        value={link.type}
                        onChange={(e) => updatePortfolioLink(index, 'type', e.target.value)}
                        style={{
                          padding: '0.5rem',
                          background: '#252525',
                          border: '1px solid #3a3a3a',
                          borderRadius: '4px',
                          color: '#fff',
                          fontSize: '0.85rem',
                          flex: 1
                        }}
                      >
                        <option value="website">Website</option>
                        <option value="behance">Behance</option>
                        <option value="dribbble">Dribbble</option>
                        <option value="github">GitHub</option>
                        <option value="instagram">Instagram Post</option>
                        <option value="youtube">YouTube Video</option>
                      </select>
                      
                      <button
                        type="button"
                        onClick={() => removePortfolioLink(index)}
                        className="btn-remove-link"
                        style={{
                          background: 'transparent',
                          color: '#ff4d4d',
                          border: '1px solid #ff4d4d',
                          padding: '0.5rem',
                          borderRadius: '4px',
                          fontSize: '0.85rem',
                          cursor: 'pointer',
                          transition: 'all 0.2s ease'
                        }}
                        onMouseOver={(e) => {
                          e.target.style.background = '#ff4d4d';
                          e.target.style.color = '#fff';
                        }}
                        onMouseOut={(e) => {
                          e.target.style.background = 'transparent';
                          e.target.style.color = '#ff4d4d';
                        }}
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                ))}

                {formData.portfolioLinks.length === 0 && (
                  <div style={{
                    textAlign: 'center',
                    padding: '2rem',
                    background: '#1a1a1a',
                    border: '1px dashed #3a3a3a',
                    borderRadius: '8px',
                    color: '#999',
                    fontSize: '0.9rem'
                  }}>
                    No additional portfolio links added yet.<br/>
                    <small style={{fontSize: '0.85rem'}}>Add Instagram posts, YouTube videos, or other portfolio items</small>
                  </div>
                )}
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
