import React, { useState, useEffect } from 'react';
import { toast } from 'react-toastify';
import { useUser } from '../context/UserContext';
import { buildApiUrl } from '../utils/api';
import LocationDropdown from './LocationDropdown';
import SkillsDropdown from './SkillsDropdown';
import AdditionalSkillsInputs, { parseAdditionalSkills, joinAdditionalSkills } from './AdditionalSkillsInputs';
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
    additionalSkills: ['', '', ''],
    instagram: '',
    twitter: '',
    portfolio: '',
    portfolioLinks: [],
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
  const [cvFile, setCvFile] = useState(null);
  const [cvFileName, setCvFileName] = useState('');
  const [isUploadingCv, setIsUploadingCv] = useState(false);
  const [portfolioFile, setPortfolioFile] = useState(null);
  const [portfolioFileName, setPortfolioFileName] = useState('');
  const [isUploadingPortfolio, setIsUploadingPortfolio] = useState(false);

  useEffect(() => {
    if (user) {
      const companyDescription = user.company?.description || user.companyDescription || user.bio || '';

      setFormData({
        fullName: user.fullName || '',
        phoneNumber: user.phoneNumber || '',
        location: user.location || 'Lagos, Nigeria',
        bio: user.userType === 'company' ? companyDescription : (user.bio || ''),
        primarySkill: user.primarySkill || '',
        secondarySkill: user.secondarySkill || '',
        additionalSkills: parseAdditionalSkills(user.additionalSkills),
        instagram: user.instagram || '',
        twitter: user.twitter || '',
        portfolio: user.portfolio || '',
        portfolioLinks: user.portfolioLinks || [],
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

      if (user.cvUrl) {
        setCvFileName(user.cvUrl.split('/').pop());
      }
      if (user.portfolioFileUrl) {
        setPortfolioFileName(user.portfolioFileUrl.split('/').pop());
      }
    }
  }, [user]);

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

  const handleCvChange = async (e) => {
    const file = e.target.files[0];
    if (file) {
      if (file.size > 10 * 1024 * 1024) {
        toast.error('File size must be less than 10MB');
        return;
      }

      const allowedTypes = [
        'application/pdf',
        'application/msword',
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        'image/jpeg',
        'image/jpg',
        'image/png',
        'image/gif',
        'image/webp'
      ];

      if (!allowedTypes.includes(file.type)) {
        toast.error('Only PDF, Word documents, and image files are allowed');
        return;
      }

      setIsUploadingCv(true);
      const loadingToast = toast.loading('Uploading CV...');

      try {
        const uploadData = new FormData();
        uploadData.append('cv', file);

        const token = localStorage.getItem('kre8_token');
        const response = await fetch(buildApiUrl('/users/cv'), {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${token}`
          },
          body: uploadData
        });

        const data = await response.json();
        toast.dismiss(loadingToast);

        if (data.success) {
          toast.success('CV uploaded successfully!');
          setCvFileName(file.name);
          if (onUpdateProfile) {
            await onUpdateProfile({ cvUrl: data.cvUrl });
          }
        } else {
          toast.error(data.message || 'Failed to upload CV');
        }
      } catch (error) {
        console.error('CV upload error:', error);
        toast.dismiss(loadingToast);
        toast.error('Network error. Failed to upload CV.');
      } finally {
        setIsUploadingCv(false);
      }
    }
  };

  const handleCvDelete = async () => {
    const loadingToast = toast.loading('Removing CV...');

    try {
      const token = localStorage.getItem('kre8_token');
      const response = await fetch(buildApiUrl('/users/cv'), {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      const data = await response.json();
      toast.dismiss(loadingToast);

      if (data.success) {
        toast.success('CV removed successfully!');
        setCvFileName('');
        if (onUpdateProfile) {
          await onUpdateProfile({ cvUrl: null });
        }
      } else {
        toast.error(data.message || 'Failed to remove CV');
      }
    } catch (error) {
      console.error('CV deletion error:', error);
      toast.dismiss(loadingToast);
      toast.error('Network error. Failed to remove CV.');
    }
  };

  const handlePortfolioFileChange = async (e) => {
    const file = e.target.files[0];
    if (file) {
      if (file.size > 10 * 1024 * 1024) {
        toast.error('File size must be less than 10MB');
        return;
      }

      const allowedTypes = [
        'application/pdf',
        'application/msword',
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        'image/jpeg',
        'image/jpg',
        'image/png',
        'image/gif',
        'image/webp'
      ];

      if (!allowedTypes.includes(file.type)) {
        toast.error('Only PDF, Word documents, and image files are allowed');
        return;
      }

      setIsUploadingPortfolio(true);
      const loadingToast = toast.loading('Uploading portfolio file...');

      try {
        const uploadData = new FormData();
        uploadData.append('portfolioFile', file);

        const token = localStorage.getItem('kre8_token');
        const response = await fetch(buildApiUrl('/users/portfolio-file'), {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${token}`
          },
          body: uploadData
        });

        const data = await response.json();
        toast.dismiss(loadingToast);

        if (data.success) {
          toast.success('Portfolio file uploaded successfully!');
          setPortfolioFileName(file.name);
          if (onUpdateProfile) {
            await onUpdateProfile({ portfolioFileUrl: data.portfolioFileUrl });
          }
        } else {
          toast.error(data.message || 'Failed to upload portfolio file');
        }
      } catch (error) {
        console.error('Portfolio file upload error:', error);
        toast.dismiss(loadingToast);
        toast.error('Network error. Failed to upload portfolio file.');
      } finally {
        setIsUploadingPortfolio(false);
      }
    }
  };

  const handlePortfolioFileDelete = async () => {
    const loadingToast = toast.loading('Removing portfolio file...');

    try {
      const token = localStorage.getItem('kre8_token');
      const response = await fetch(buildApiUrl('/users/portfolio-file'), {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      const data = await response.json();
      toast.dismiss(loadingToast);

      if (data.success) {
        toast.success('Portfolio file removed successfully!');
        setPortfolioFileName('');
        if (onUpdateProfile) {
          await onUpdateProfile({ portfolioFileUrl: null });
        }
      } else {
        toast.error(data.message || 'Failed to remove portfolio file');
      }
    } catch (error) {
      console.error('Portfolio file deletion error:', error);
      toast.dismiss(loadingToast);
      toast.error('Network error. Failed to remove portfolio file.');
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

  const getYouTubeThumbnail = (videoId) => {
    return `https://img.youtube.com/vi/${videoId}/hqdefault.jpg`;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    const loadingToast = toast.loading('Updating profile...');

    try {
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
          companyLocation: formData.companyLocation
        };
      } else {
        dataToSend = {
          fullName: formData.fullName,
          phoneNumber: formData.phoneNumber,
          location: formData.location,
          bio: formData.bio,
          primarySkill: formData.primarySkill,
          secondarySkill: formData.secondarySkill,
          additionalSkills: joinAdditionalSkills(formData.additionalSkills),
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
        toast.success('Profile updated successfully!');
        setTimeout(() => {
          onClose();
          if (!onUpdateProfile) {
            window.location.reload();
          }
        }, 1000);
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

            {user?.userType !== 'company' && (
              <div className="form-section">
                <h3 className="section-title">Documents</h3>
                
                <div className="form-group">
                  <label>CV/Resume</label>
                  <div className="file-upload-section">
                    <input 
                      type="file" 
                      id="cv-upload" 
                      accept=".pdf,.doc,.docx,.jpg,.jpeg,.png,.gif,.webp" 
                      onChange={handleCvChange} 
                      disabled={isUploadingCv} 
                      style={{ display: 'none' }} 
                    />
                    <div className="file-upload-actions">
                      {cvFileName ? (
                        <div className="file-info">
                          <span className="file-name">{cvFileName}</span>
                          {!isUploadingCv && (
                            <button 
                              type="button" 
                              onClick={handleCvDelete} 
                              className="btn-remove-file"
                              style={{ marginLeft: '8px', padding: '0.25rem 0.5rem', background: 'transparent', color: '#ef4444', border: '1px solid #ef4444', borderRadius: '4px', fontSize: '0.75rem', cursor: 'pointer' }}
                            >
                              Remove
                            </button>
                          )}
                        </div>
                      ) : (
                        <label 
                          htmlFor="cv-upload" 
                          className="btn-upload-file"
                          style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', padding: '0.5rem 1rem', background: 'var(--color-primary, #00ff88)', color: 'var(--color-black, #000000)', border: 'none', borderRadius: 'var(--radius-base, 6px)', fontSize: '0.85rem', fontWeight: 600, cursor: isUploadingCv ? 'not-allowed' : 'pointer', opacity: isUploadingCv ? 0.6 : 1 }}
                        >
                          {isUploadingCv ? 'Uploading...' : 'Upload CV'}
                        </label>
                      )}
                    </div>
                    <small style={{ color: 'var(--text-muted, #6b7280)', fontSize: '0.75rem', marginTop: '0.5rem', display: 'block' }}>
                      Accepted formats: PDF, Word documents, Images (JPG, PNG, GIF, WebP). Max size: 10MB
                    </small>
                  </div>
                </div>

                <div className="form-group">
                  <label>Portfolio File</label>
                  <div className="file-upload-section">
                    <input 
                      type="file" 
                      id="portfolio-file-upload" 
                      accept=".pdf,.doc,.docx,.jpg,.jpeg,.png,.gif,.webp" 
                      onChange={handlePortfolioFileChange} 
                      disabled={isUploadingPortfolio} 
                      style={{ display: 'none' }} 
                    />
                    <div className="file-upload-actions">
                      {portfolioFileName ? (
                        <div className="file-info">
                          <span className="file-name">{portfolioFileName}</span>
                          {!isUploadingPortfolio && (
                            <button 
                              type="button" 
                              onClick={handlePortfolioFileDelete} 
                              className="btn-remove-file"
                              style={{ marginLeft: '8px', padding: '0.25rem 0.5rem', background: 'transparent', color: '#ef4444', border: '1px solid #ef4444', borderRadius: '4px', fontSize: '0.75rem', cursor: 'pointer' }}
                            >
                              Remove
                            </button>
                          )}
                        </div>
                      ) : (
                        <label 
                          htmlFor="portfolio-file-upload" 
                          className="btn-upload-file"
                          style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', padding: '0.5rem 1rem', background: 'var(--color-primary, #00ff88)', color: 'var(--color-black, #000000)', border: 'none', borderRadius: 'var(--radius-base, 6px)', fontSize: '0.85rem', fontWeight: 600, cursor: isUploadingPortfolio ? 'not-allowed' : 'pointer', opacity: isUploadingPortfolio ? 0.6 : 1 }}
                        >
                          {isUploadingPortfolio ? 'Uploading...' : 'Upload Portfolio File'}
                        </label>
                      )}
                    </div>
                    <small style={{ color: 'var(--text-muted, #6b7280)', fontSize: '0.75rem', marginTop: '0.5rem', display: 'block' }}>
                      Accepted formats: PDF, Word documents, Images (JPG, PNG, GIF, WebP). Max size: 10MB
                    </small>
                  </div>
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
                <textarea id={user?.userType === 'company' ? 'companyDescription' : 'bio'} name={user?.userType === 'company' ? 'companyDescription' : 'bio'} value={user?.userType === 'company' ? formData.companyDescription : formData.bio} onChange={handleChange} rows="4" placeholder={user?.userType === 'company' ? 'Tell us about your company and what makes you unique...' : 'Tell us about yourself...'} />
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
                  <select id="companySize" name="companySize" value={formData.companySize} onChange={handleChange} required>
                    <option value="">Select company size</option>
                    <option value="1-10">1-10 employees</option>
                    <option value="11-50">11-50 employees</option>
                    <option value="51-200">51-200 employees</option>
                    <option value="200+">200+ employees</option>
                  </select>
                </div>
                <LocationDropdown name="companyLocation" label="Company Location" value={formData.companyLocation} onChange={handleChange} placeholder="Select company state" required />
              </div>
            )}

            {user?.userType !== 'company' && (
              <div className="form-section">
                <h3 className="section-title">Skills</h3>
                <SkillsDropdown name="primarySkill" label="Primary Skill" value={formData.primarySkill} onChange={handleChange} placeholder="Select your primary skill" required />
                <SkillsDropdown name="secondarySkill" label="Secondary Skill" value={formData.secondarySkill} onChange={handleChange} placeholder="Select your secondary skill" required />
                <AdditionalSkillsInputs
                  values={formData.additionalSkills}
                  onChange={(skills) => setFormData(prev => ({ ...prev, additionalSkills: skills }))}
                />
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
                <label htmlFor="twitter">Twitter Username</label>
                <div className="input-with-prefix">
                  <span className="input-prefix">@</span>
                  <input type="text" id="twitter" name="twitter" value={formData.twitter} onChange={handleChange} placeholder="username" />
                </div>
              </div>
            </div>

            {user?.userType !== 'company' && (
              <div className="form-section">
                <h3 className="section-title">Portfolio Links</h3>
                <div className="form-group">
                  <label htmlFor="portfolio">Main Portfolio</label>
                  <input type="url" id="portfolio" name="portfolio" value={formData.portfolio} onChange={handleChange} placeholder="https://yourportfolio.com" />
                </div>
                <div className="portfolio-links-manager">
                  <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem'}}>
                    <label style={{margin: 0, fontWeight: 600, color: '#111827'}}>Additional Portfolio Items</label>
                    <button type="button" onClick={addPortfolioLink} className="btn-add-link" style={{ background: 'var(--color-primary, #00ff88)', color: 'var(--color-black, #000000)', border: 'none', padding: '0.5rem 1rem', borderRadius: 'var(--radius-base, 6px)', fontSize: '0.85rem', fontWeight: 600, cursor: 'pointer' }}>+ Add Link</button>
                  </div>
                  {formData.portfolioLinks.map((link, index) => (
                    <div key={link.id || index} className="portfolio-link-item" style={{ background: '#ffffff', border: '1px solid #e5e7eb', borderRadius: '8px', padding: '1rem', marginBottom: '0.75rem' }}>
                      <div style={{display: 'flex', gap: '0.75rem', marginBottom: '0.75rem'}}>
                        <input type="text" placeholder="Title" value={link.title} onChange={(e) => updatePortfolioLink(index, 'title', e.target.value)} style={{ width: '100%', padding: '0.5rem' }} />
                        <input type="url" placeholder="URL" value={link.url} onChange={(e) => updatePortfolioLink(index, 'url', e.target.value)} onMouseEnter={() => { if (link.type === 'youtube' && getYouTubeVideoId(link.url)) setHoveredVideo(getYouTubeVideoId(link.url)); }} onMouseLeave={() => setHoveredVideo(null)} style={{ width: '100%', padding: '0.5rem' }} />
                      </div>
                      {hoveredVideo === getYouTubeVideoId(link.url) && link.type === 'youtube' && (
                        <img src={getYouTubeThumbnail(hoveredVideo)} alt="YouTube preview" style={{ width: '100%', borderRadius: '8px', marginBottom: '0.75rem' }} />
                      )}
                      <textarea placeholder="Description (max 100 characters)" value={link.description || ''} maxLength={100} onChange={(e) => { if (e.target.value.length <= 100) updatePortfolioLink(index, 'description', e.target.value); }} style={{ width: '100%', padding: '0.5rem', minHeight: '60px' }} />
                      <div style={{display: 'flex', gap: '0.5rem', alignItems: 'center', marginTop: '0.5rem'}}>
                        <select value={link.type} onChange={(e) => updatePortfolioLink(index, 'type', e.target.value)} style={{ padding: '0.5rem', flex: 1 }}>
                          <option value="website">Website</option>
                          <option value="behance">Behance</option>
                          <option value="dribbble">Dribbble</option>
                          <option value="github">GitHub</option>
                          <option value="instagram">Instagram Post</option>
                          <option value="youtube">YouTube Video</option>
                        </select>
                        <button type="button" onClick={() => removePortfolioLink(index)} className="btn-remove-link">Remove</button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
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
