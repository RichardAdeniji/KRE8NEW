import React, { useState, useEffect } from 'react';
import { toast } from 'react-toastify';
import { useUser } from '../context/UserContext';
import { buildApiUrl } from '../utils/api';
import './EditProfileModal.css';

const EditProfileModal = ({ isOpen, onClose, user, onUpdateProfile }) => {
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
    // Company-specific fields
    companyDescription: '',
    companyWebsite: '',
    companyIndustry: '',
    companySize: '',
    companyLocation: ''
  });

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [hoveredVideo, setHoveredVideo] = useState(null);
  const [avatarPreview, setAvatarPreview] = useState(null);
  const [isUploadingAvatar, setIsUploadingAvatar] = useState(false);

  // Initialize form data when user prop changes
  useEffect(() => {
    console.log('EditProfileModal useEffect triggered', { user, isOpen });
    if (user) {
      // For companies, use company description from nested company object or fallback to bio
      const companyDescription = user.company?.description || user.companyDescription || user.bio || '';
      
      setFormData({
        fullName: user.fullName || '',
        phoneNumber: user.phoneNumber || '',
        location: user.location || 'Lagos, Nigeria',
        bio: user.userType === 'company' ? companyDescription : (user.bio || ''),
        primarySkill: user.primarySkill || '',
        secondarySkill: user.secondarySkill || '',
        additionalSkills: user.additionalSkills || '',
        instagram: user.instagram || '',
        twitter: user.twitter || '',
        portfolio: user.portfolio || '',
        portfolioLinks: user.portfolioLinks || [],
        // Company-specific fields - check nested company object first
        companyDescription: companyDescription,
        companyWebsite: user.company?.website || user.companyWebsite || '',
        companyIndustry: user.company?.industry || user.companyIndustry || '',
        companySize: user.company?.companySize || user.companySize || '',
        companyLocation: user.company?.location || user.companyLocation || ''
      });
      
      // Set avatar preview if user has profile picture
      if (user.profilePicture) {
        setAvatarPreview(user.profilePicture.startsWith('http') ? user.profilePicture : buildApiUrl(user.profilePicture));
      } else {
        setAvatarPreview(null);
      }
    }
  }, [user]);

  // Handle avatar file selection and auto-upload
  const handleAvatarChange = async (e) => {
    const file = e.target.files[0];
    if (file) {
      // Validate file size (5MB limit)
      if (file.size > 5 * 1024 * 1024) {
        toast.error('File size must be less than 5MB');
        return;
      }
      
      // Validate file type
      if (!file.type.startsWith('image/')) {
        toast.error('Only image files are allowed');
        return;
      }
      
      // Create preview immediately
      const reader = new FileReader();
      reader.onloadend = () => {
        setAvatarPreview(reader.result);
      };
      reader.readAsDataURL(file);
      
      // Auto-upload the file
      setIsUploadingAvatar(true);
      const loadingToast = toast.loading('Uploading avatar...');
      
      try {
        const formData = new FormData();
        formData.append('avatar', file);
        
        const token = localStorage.getItem('kre8_token');
        const response = await fetch(buildApiUrl('/users/avatar'), {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${token}`
          },
          body: formData
        });
        
        const data = await response.json();
        
        toast.dismiss(loadingToast);
        
        if (data.success) {
          toast.success('Avatar uploaded successfully!');
          setAvatarPreview(buildApiUrl(data.avatarUrl));
          
          // Update user context with new avatar
          if (onUpdateProfile) {
            await onUpdateProfile({ profilePicture: data.avatarUrl });
          }
        } else {
          toast.error(data.message || 'Failed to upload avatar');
          // Reset preview on error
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
        // Reset preview on error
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

  // Handle avatar deletion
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
        
        // Update user context
        if (onUpdateProfile) {
          await onUpdateProfile({ profilePicture: null });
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
    console.log('EditProfileModal: isOpen is false, returning null');
    return null;
  }

  // Remove defensive check to allow modal to render even with missing user data
  console.log('EditProfileModal: rendering modal', { user, formData });

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => {
      const updates = { [name]: value };
      
      // For companies, when companyDescription changes, also update bio
      if (user?.userType === 'company' && name === 'companyDescription') {
        updates.bio = value;
      }
      
      return {
        ...prev,
        ...updates
      };
    });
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
      // Prepare data based on user type
      let dataToSend = { ...formData };
      
      // For companies, use company-specific fields
      if (user?.userType === 'company') {
        dataToSend = {
          fullName: formData.fullName,
          phoneNumber: formData.phoneNumber,
          location: formData.location,
          bio: formData.companyDescription, // Use companyDescription as bio
          companyDescription: formData.companyDescription,
          companyWebsite: formData.companyWebsite,
          companyIndustry: formData.companyIndustry,
          companySize: formData.companySize,
          companyLocation: formData.companyLocation
        };
      } else {
        // For freelancers, use standard fields
        dataToSend = {
          fullName: formData.fullName,
          phoneNumber: formData.phoneNumber,
          location: formData.location,
          bio: formData.bio,
          primarySkill: formData.primarySkill,
          secondarySkill: formData.secondarySkill,
          additionalSkills: formData.additionalSkills,
          instagram: formData.instagram,
          twitter: formData.twitter,
          portfolio: formData.portfolio,
          portfolioLinks: formData.portfolioLinks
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
        toast.success('✅ Profile updated successfully!');
        setTimeout(() => {
          onClose();
          if (!onUpdateProfile) {
            window.location.reload(); // Only reload for non-admin edits
          }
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
            {/* Avatar Upload Section */}
            <div className="form-section">
              <h3 className="section-title">Profile Picture</h3>
              
              <div className="avatar-upload-section">
                <div className="avatar-preview-container">
                  {avatarPreview ? (
                    <img 
                      src={avatarPreview} 
                      alt="Avatar preview" 
                      className="avatar-preview-image"
                    />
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
                  <input
                    type="file"
                    id="avatar-upload"
                    accept="image/*"
                    onChange={handleAvatarChange}
                    disabled={isUploadingAvatar}
                    style={{ display: 'none' }}
                  />
                  
                  <label 
                    htmlFor="avatar-upload" 
                    className="btn-upload-avatar"
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '8px',
                      padding: '0.5rem 1rem',
                      background: 'var(--color-primary, #00ff88)',
                      color: 'var(--color-black, #000000)',
                      border: 'none',
                      borderRadius: 'var(--radius-base, 6px)',
                      fontSize: '0.85rem',
                      fontWeight: 600,
                      cursor: isUploadingAvatar ? 'not-allowed' : 'pointer',
                      opacity: isUploadingAvatar ? 0.6 : 1,
                      transition: 'all 0.2s ease'
                    }}
                  >
                    {isUploadingAvatar ? (
                      <>
                        <div style={{
                          width: '14px',
                          height: '14px',
                          border: '2px solid rgba(0,0,0,0.15)',
                          borderTopColor: '#000',
                          borderRadius: '50%',
                          animation: 'spin 0.8s linear infinite',
                        }} />
                        Uploading...
                      </>
                    ) : (
                      <>
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
                          <polyline points="17 8 12 3 7 8"/>
                          <line x1="12" y1="3" x2="12" y2="15"/>
                        </svg>
                        Choose Image
                      </>
                    )}
                  </label>
                  
                  {avatarPreview && !isUploadingAvatar && (
                    <button
                      type="button"
                      onClick={handleAvatarDelete}
                      className="btn-remove-avatar"
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '8px',
                        padding: '0.5rem 1rem',
                        background: 'transparent',
                        color: 'var(--color-secondary, #ef4444)',
                        border: '1px solid var(--color-secondary, #ef4444)',
                        borderRadius: 'var(--radius-base, 6px)',
                        fontSize: '0.85rem',
                        fontWeight: 600,
                        cursor: 'pointer',
                        transition: 'all 0.2s ease'
                      }}
                    >
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <polyline points="3 6 5 6 21 6"/>
                        <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>
                      </svg>
                      Remove Avatar
                    </button>
                  )}
                </div>
                
                <small style={{
                  color: 'var(--text-muted, #6b7280)',
                  fontSize: '0.75rem',
                  marginTop: '0.5rem',
                  display: 'block'
                }}>
                  Image uploads automatically when selected. Accepted formats: JPG, PNG, GIF, WebP. Max size: 5MB
                </small>
              </div>
            </div>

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

              {user?.userType !== 'company' && (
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
              )}
            </div>

            {/* About */}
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

            {/* Company-specific fields */}
            {user?.userType === 'company' && (
              <div className="form-section">
                <h3 className="section-title">Company Details</h3>
                
                <div className="form-group">
                  <label htmlFor="companyWebsite">Website</label>
                  <input
                    type="text"
                    id="companyWebsite"
                    name="companyWebsite"
                    value={formData.companyWebsite}
                    onChange={handleChange}
                    placeholder="www.yourcompany.com"
                  />
                  <small style={{color: 'var(--text-muted)', fontSize: '0.75rem', marginTop: '0.25rem', display: 'block'}}>
                    Enter without https:// (e.g., www.yourcompany.com)
                  </small>
                </div>

                <div className="form-group">
                  <label htmlFor="companyIndustry">Industry *</label>
                  <select
                    id="companyIndustry"
                    name="companyIndustry"
                    value={formData.companyIndustry}
                    onChange={handleChange}
                    required
                  >
                    <option value="">Select your industry</option>
                    <option value="Technology">Technology</option>
                    <option value="Media & Entertainment">Media & Entertainment</option>
                    <option value="Advertising & Marketing">Advertising & Marketing</option>
                    <option value="Agency">Agency</option>
                    <option value="Startup">Startup</option>
                    <option value="Corporate">Corporate</option>
                    <option value="E-commerce">E-commerce</option>
                    <option value="Education">Education</option>
                    <option value="Finance">Finance</option>
                    <option value="Healthcare">Healthcare</option>
                    <option value="Manufacturing">Manufacturing</option>
                    <option value="Real Estate">Real Estate</option>
                    <option value="Retail">Retail</option>
                    <option value="Telecommunications">Telecommunications</option>
                    <option value="Other">Other</option>
                  </select>
                </div>

                <div className="form-group">
                  <label htmlFor="companySize">Company Size *</label>
                  <select
                    id="companySize"
                    name="companySize"
                    value={formData.companySize}
                    onChange={handleChange}
                    required
                  >
                    <option value="">Select company size</option>
                    <option value="1-10">1-10 employees</option>
                    <option value="11-50">11-50 employees</option>
                    <option value="51-200">51-200 employees</option>
                    <option value="200+">200+ employees</option>
                  </select>
                </div>

                <div className="form-group">
                  <label htmlFor="companyLocation">Company Location *</label>
                  <input
                    type="text"
                    id="companyLocation"
                    name="companyLocation"
                    value={formData.companyLocation}
                    onChange={handleChange}
                    placeholder="City, Country (e.g., Lagos, Nigeria)"
                    required
                  />
                </div>
              </div>
            )}

            {/* Skills - Only for non-company users */}
            {user?.userType !== 'company' && (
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
            )}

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

            {/* Portfolio - Only for non-company users */}
            {user?.userType !== 'company' && (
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
                <small style={{color: 'var(--text-muted, #6b7280)', fontSize: '0.85rem', marginTop: '0.25rem', display: 'block'}}>
                  Your primary portfolio website (optional)
                </small>
              </div>

              {/* Multiple portfolio links */}
              <div className="portfolio-links-manager">
                <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem'}}>
                  <label style={{margin: 0, fontWeight: 600, color: '#111827'}}>Additional Portfolio Items</label>
                  <button
                    type="button"
                    onClick={addPortfolioLink}
                    className="btn-add-link"
                    style={{
                      background: 'var(--color-primary, #00ff88)',
                      color: 'var(--color-black, #000000)',
                      border: 'none',
                      padding: '0.5rem 1rem',
                      borderRadius: 'var(--radius-base, 6px)',
                      fontSize: '0.85rem',
                      fontWeight: 600,
                      cursor: 'pointer',
                      transition: 'all 0.2s ease'
                    }}
                    onMouseOver={(e) => {
                      e.target.style.background = 'var(--color-primary-dark, #00cc6a)';
                      e.target.style.transform = 'translateY(-1px)';
                    }}
                    onMouseOut={(e) => {
                      e.target.style.background = 'var(--color-primary, #00ff88)';
                      e.target.style.transform = 'translateY(0)';
                    }}
                  >
                    + Add Link
                  </button>
                </div>

                {formData.portfolioLinks.map((link, index) => (
                  <div key={link.id || index} className="portfolio-link-item" style={{
                    background: 'var(--color-white, #ffffff)',
                    border: '1px solid var(--color-gray-200, #e5e7eb)',
                    borderRadius: 'var(--radius-base, 8px)',
                    padding: '1rem',
                    marginBottom: '0.75rem',
                    boxShadow: 'var(--shadow-sm, 0 1px 2px rgba(0, 0, 0, 0.05))'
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
                            background: 'var(--color-white, #ffffff)',
                            border: '1px solid var(--color-gray-200, #e5e7eb)',
                            borderRadius: 'var(--radius-sm, 4px)',
                            color: 'var(--text-main, #111827)',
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
                              background: 'var(--color-white, #ffffff)',
                              border: '1px solid var(--color-gray-200, #e5e7eb)',
                              borderRadius: 'var(--radius-sm, 4px)',
                              color: 'var(--text-main, #111827)',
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
                              background: 'var(--color-white, #ffffff)',
                              border: '2px solid var(--color-primary, #00ff88)',
                              borderRadius: 'var(--radius-base, 8px)',
                              overflow: 'hidden',
                              boxShadow: 'var(--shadow-lg, 0 8px 32px rgba(0, 255, 136, 0.2))'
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
                                  background: 'rgba(0, 0, 0, 0.8)',
                                  borderRadius: 'var(--radius-sm, 8px)',
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'center'
                                }}>
                                  <svg width="24" height="24" viewBox="0 0 24 24" fill="#ffffff">
                                    <path d="M8 5v14l11-7z"/>
                                  </svg>
                                </div>
                              </div>
                              <div style={{
                                padding: '0.5rem',
                                background: 'var(--color-gray-50, #f9fafb)',
                                color: 'var(--text-main, #111827)',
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
                          background: 'var(--color-white, #ffffff)',
                          border: '1px solid var(--color-gray-200, #e5e7eb)',
                          borderRadius: 'var(--radius-sm, 4px)',
                          color: 'var(--text-main, #111827)',
                          fontSize: '0.9rem',
                          minHeight: '60px',
                          resize: 'vertical'
                        }}
                      />
                      <div style={{
                        textAlign: 'right',
                        fontSize: '0.75rem',
                        color: 'var(--text-muted, #6b7280)',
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
                          background: 'var(--color-white, #ffffff)',
                          border: '1px solid var(--color-gray-200, #e5e7eb)',
                          borderRadius: 'var(--radius-sm, 4px)',
                          color: 'var(--text-main, #111827)',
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
                          color: 'var(--color-secondary, #ef4444)',
                          border: '1px solid var(--color-secondary, #ef4444)',
                          padding: '0.5rem',
                          borderRadius: 'var(--radius-sm, 4px)',
                          fontSize: '0.85rem',
                          cursor: 'pointer',
                          transition: 'all 0.2s ease'
                        }}
                        onMouseOver={(e) => {
                          e.target.style.background = 'var(--color-secondary, #ef4444)';
                          e.target.style.color = 'var(--color-white, #ffffff)';
                        }}
                        onMouseOut={(e) => {
                          e.target.style.background = 'transparent';
                          e.target.style.color = 'var(--color-secondary, #ef4444)';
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
                    background: 'var(--color-gray-50, #f9fafb)',
                    border: '1px dashed var(--color-gray-300, #d1d5db)',
                    borderRadius: 'var(--radius-base, 8px)',
                    color: 'var(--text-muted, #6b7280)',
                    fontSize: '0.9rem'
                  }}>
                    No additional portfolio links added yet.<br/>
                    <small style={{fontSize: '0.85rem'}}>Add Instagram posts, YouTube videos, or other portfolio items</small>
                  </div>
                )}
              </div>
            </div>
            )}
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
