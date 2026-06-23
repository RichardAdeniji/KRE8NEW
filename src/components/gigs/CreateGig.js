import React, { useState } from 'react';
import { buildApiUrl } from '../../utils/api';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import { useUser } from '../../context/UserContext';
import './GigForm.css';

const CreateGig = () => {
  const navigate = useNavigate();
  const { user, isAuthenticated } = useUser();
  const [formData, setFormData] = useState({
    title: '',
    category: '',
    description: '',
    price: '',
    negotiable: false,
    location: '',
    workArrangement: 'remote', // onsite, remote, hybrid
    requirements: '',
    skills: '',
    companyName: '',
    modeOfApplication: '',
    // Guest info
    guestName: '',
    guestEmail: '',
    guestPhone: ''
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errors, setErrors] = useState({});

  const categories = [
    'Web Development',
    'Mobile Development',
    'Graphic Design',
    'Writing & Translation',
    'Digital Marketing',
    'Video & Animation',
    'Music & Audio',
    'Business',
    'Data Science',
    'Photography'
  ];

  const handleChange = (e) => {
    const { name, value } = e.target;
    if (name === 'skills') {
      // Keep raw value; parsing is done on render and submit
      setFormData(prev => ({ ...prev, skills: value }));
    } else {
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
    }
    
    // Clear error when user types
    if (errors[name]) {
      setErrors(prev => ({
        ...prev,
        [name]: ''
      }));
    }
  };

  const validateForm = () => {
    const newErrors = {};
    
    if (!formData.title.trim()) {
      newErrors.title = 'Title is required';
    }
    
    if (!formData.category) {
      newErrors.category = 'Please select a category';
    }
    
    if (!formData.description.trim()) {
      newErrors.description = 'Description is required';
    } else if (formData.description.length < 50) {
      newErrors.description = 'Description should be at least 50 characters';
    }
    
    if (!formData.negotiable) {
      if (!formData.price || isNaN(formData.price)) {
        newErrors.price = 'Salary/pay is required';
      } else if (parseFloat(formData.price) < 5) {
        newErrors.price = 'Minimum salary/pay is ₦5';
      }
    }

    if (!isAuthenticated) {
      if (!formData.guestName.trim()) {
        newErrors.guestName = 'Name is required for guest posting';
      }
      if (!formData.guestEmail.trim()) {
        newErrors.guestEmail = 'Email is required for guest posting';
      } else if (!/\S+@\S+\.\S+/.test(formData.guestEmail)) {
        newErrors.guestEmail = 'Invalid email address';
      }
    }

    // Validate max 6 skills
    const skillsList = formData.skills
      .split(',')
      .map(s => s.trim())
      .filter(Boolean);
    if (skillsList.length > 6) {
      newErrors.skills = 'Maximum of 6 required skills allowed';
    }
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!validateForm()) {
      return;
    }
    
    setIsSubmitting(true);
    
    try {
      const token = localStorage.getItem('kre8_token');
      const headers = { 'Content-Type': 'application/json' };
      if (token) {
        headers.Authorization = `Bearer ${token}`;
      }

      const requestData = {
      title: formData.title,
      category: formData.category,
      description: formData.description,
      // Persist skills as a comma-separated string (backend stores text)
      skills: formData.skills
        .split(',')
        .map(s => s.trim())
        .filter(Boolean)
        .join(','),
      price: formData.negotiable ? 0 : parseFloat(formData.price),
      negotiable: !!formData.negotiable,
      location: formData.location,
      workArrangement: formData.workArrangement,
      requirements: formData.requirements,
      companyName: formData.companyName,
      modeOfApplication: formData.modeOfApplication,
      // Include guest info if not logged in
      ...(!isAuthenticated && {
        guestName: formData.guestName,
        guestEmail: formData.guestEmail,
        guestPhone: formData.guestPhone
      })
    };
      
      console.log('Sending gig data:', requestData);
      
      const response = await fetch(buildApiUrl('/gigs'), {
        method: 'POST',
        headers,
        body: JSON.stringify(requestData)
      });
      
      const data = await response.json();
      
      if (!response.ok) {
        console.error('Backend error response:', data);
        throw new Error(data.message || 'Failed to create gig');
      }
      
      toast.success('Gig created successfully!');
      navigate('/gigs');
    } catch (error) {
      console.error('Error creating gig:', error);
      toast.error(error.message || 'Failed to create gig. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="gig-form-container">
      <div className="gig-form-card">
        <h2>Post a New Job</h2>
        <p className="subtitle">Describe the job you need done and let professionals apply</p>
        
        <form onSubmit={handleSubmit}>
          {!isAuthenticated && (
            <div className="guest-info-section">
              <h3 className="section-title">Contact Information</h3>
              <p className="section-subtitle">You are posting as a guest. Please provide your contact details.</p>
              
              <div className="form-group">
                <label htmlFor="guestName">Your Full Name *</label>
                <input
                  type="text"
                  id="guestName"
                  name="guestName"
                  value={formData.guestName}
                  onChange={handleChange}
                  placeholder="e.g., John Doe"
                  className={errors.guestName ? 'error' : ''}
                />
                {errors.guestName && <span className="error-message">{errors.guestName}</span>}
              </div>

              <div className="form-row">
                <div className="form-group half-width">
                  <label htmlFor="guestEmail">Email Address *</label>
                  <input
                    type="email"
                    id="guestEmail"
                    name="guestEmail"
                    value={formData.guestEmail}
                    onChange={handleChange}
                    placeholder="e.g., john@example.com"
                    className={errors.guestEmail ? 'error' : ''}
                  />
                  {errors.guestEmail && <span className="error-message">{errors.guestEmail}</span>}
                </div>
                <div className="form-group half-width">
                  <label htmlFor="guestPhone">Phone Number (Optional)</label>
                  <input
                    type="tel"
                    id="guestPhone"
                    name="guestPhone"
                    value={formData.guestPhone}
                    onChange={handleChange}
                    placeholder="e.g., +234 800 000 0000"
                  />
                </div>
              </div>
              <div className="divider" style={{ margin: '1.5rem 0' }}></div>
            </div>
          )}

          <div className="form-group">
            <label htmlFor="title">Job Title *</label>
            <input
              type="text"
              id="title"
              name="title"
              value={formData.title}
              onChange={handleChange}
              placeholder="e.g., Need a professional logo designer for my startup"
              className={errors.title ? 'error' : ''}
            />
            {errors.title && <span className="error-message">{errors.title}</span>}
          </div>
          
          <div className="form-group">
            <label htmlFor="category">Category *</label>
            <select
              id="category"
              name="category"
              value={formData.category}
              onChange={handleChange}
              className={errors.category ? 'error' : ''}
            >
              <option value="">Select a category</option>
              {categories.map(category => (
                <option key={category} value={category}>
                  {category}
                </option>
              ))}
            </select>
            {errors.category && <span className="error-message">{errors.category}</span>}
          </div>
          
          <div className="form-group">
            <label htmlFor="description">Job Description *</label>
            <textarea
              id="description"
              name="description"
              value={formData.description}
              onChange={handleChange}
              placeholder="Describe what you need done, project requirements, expected deliverables..."
              rows={6}
              className={errors.description ? 'error' : ''}
            />
            <div className="character-count">
              {formData.description.length}/1200 characters
            </div>
            {errors.description && <span className="error-message">{errors.description}</span>}
          </div>
          
          <div className="form-row">
            <div className="form-group three-quarters-width">
              <label htmlFor="price">Salary/Pay (₦) *</label>
              <div className="price-input-wrapper">
                <span className="currency-symbol">₦</span>
                <input
                  type="number"
                  id="price"
                  name="price"
                  value={formData.price}
                  onChange={handleChange}
                  min="5"
                  step="5"
                  placeholder="e.g., 250000"
                  className={errors.price ? 'error' : ''}
                  disabled={formData.negotiable}
                />
              </div>
              {errors.price && <span className="error-message">{errors.price}</span>}
            </div>

            <div className="form-group quarter-width">
              <div className="negotiable-container" onClick={() => setFormData(prev => ({ ...prev, negotiable: !prev.negotiable }))}>
                <input
                  type="checkbox"
                  name="negotiable"
                  id="negotiable"
                  checked={formData.negotiable}
                  onChange={(e) => {
                    e.stopPropagation();
                    setFormData(prev => ({ ...prev, negotiable: e.target.checked }));
                  }}
                />
                <label htmlFor="negotiable">Negotiable</label>
              </div>
            </div>
          </div>


          <div className="form-row">
            <div className="form-group half-width">
              <label htmlFor="location">Location (City/Region)</label>
              <input
                type="text"
                id="location"
                name="location"
                value={formData.location}
                onChange={handleChange}
                placeholder="e.g., Lagos, NG"
              />
            </div>

            <div className="form-group half-width">
              <label htmlFor="workArrangement">Work Arrangement</label>
              <select
                id="workArrangement"
                name="workArrangement"
                value={formData.workArrangement}
                onChange={handleChange}
              >
                <option value="onsite">Onsite</option>
                <option value="remote">Remote</option>
                <option value="hybrid">Hybrid</option>
              </select>
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="companyName">Company Name</label>
            <input
              type="text"
              id="companyName"
              name="companyName"
              value={formData.companyName}
              onChange={handleChange}
              placeholder="e.g., KRE8 Technologies Ltd."
            />
          </div>

          <div className="form-group">
            <label htmlFor="modeOfApplication">Mode of Application</label>
            <textarea
              id="modeOfApplication"
              name="modeOfApplication"
              value={formData.modeOfApplication}
              onChange={handleChange}
              placeholder="e.g., Send CV and portfolio to jobs@example.com"
              rows={3}
            />
          </div>

          <div className="form-group">
            <label htmlFor="skills">Required Skills (comma separated, max 6)</label>
            <input
              type="text"
              id="skills"
              name="skills"
              value={formData.skills}
              onChange={handleChange}
              placeholder="e.g., React, Node.js, Figma, Copywriting"
              className={errors.skills ? 'error' : ''}
            />
            {errors.skills && <span className="error-message">{errors.skills}</span>}
            {formData.skills?.trim() && (
              <div className="gig-skills-row" style={{ marginTop: '8px' }}>
                {formData.skills.split(',')
                  .map(s => s.trim())
                  .filter(Boolean)
                  .map((skill, idx) => (
                    <span key={idx} className="skill-pill">{skill}</span>
                  ))}
              </div>
            )}
          </div>
          
          
          
          <div className="form-actions">
            <button 
              type="button" 
              className="btn-secondary"
              onClick={() => navigate(-1)}
              disabled={isSubmitting}
            >
              Cancel
            </button>
            <button 
              type="submit" 
              className="btn-primary"
              disabled={isSubmitting}
            >
              {isSubmitting ? 'Posting...' : 'Post Job'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default CreateGig;
