import React, { useState } from 'react';
import { buildApiUrl } from '../../utils/api';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import './GigForm.css';

const CreateGig = () => {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    title: '',
    category: '',
    description: '',
    priceMin: '',
    priceMax: '',
    negotiable: false,
    location: '',
    workArrangement: 'remote', // onsite, remote, hybrid
    requirements: '',
    skills: ''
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
      if (!formData.priceMin || isNaN(formData.priceMin)) {
        newErrors.priceMin = 'Enter min price or choose negotiable';
      }
      if (!formData.priceMax || isNaN(formData.priceMax)) {
        newErrors.priceMax = 'Enter max price or choose negotiable';
      }
      if (!newErrors.priceMin && !newErrors.priceMax) {
        const min = parseFloat(formData.priceMin);
        const max = parseFloat(formData.priceMax);
        if (min < 5) newErrors.priceMin = 'Minimum price is $5';
        if (max < min) newErrors.priceMax = 'Max must be >= min';
      }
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
      const response = await fetch(buildApiUrl('/gigs'), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          title: formData.title,
          category: formData.category,
          description: formData.description,
          // Persist skills as a comma-separated string (backend stores text)
          skills: formData.skills
            .split(',')
            .map(s => s.trim())
            .filter(Boolean)
            .join(','),
          priceRange: formData.negotiable ? null : `${parseFloat(formData.priceMin)} - ${parseFloat(formData.priceMax)}`,
          negotiable: !!formData.negotiable,
          location: formData.location,
          workArrangement: formData.workArrangement,
          // Temporary compatibility with backend expected fields
          price: formData.negotiable ? 0 : parseFloat(formData.priceMin),
          deliveryTime: 7
        })
      });
      
      const data = await response.json();
      
      if (!response.ok) {
        throw new Error(data.message || 'Failed to create gig');
      }
      
      toast.success('Gig created successfully!');
      navigate(`/gig/${data.gig.id}`);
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
            <div className="form-group half-width">
              <label htmlFor="priceMin">Price Range (Min) *</label>
              <input
                type="number"
                id="priceMin"
                name="priceMin"
                value={formData.priceMin}
                onChange={handleChange}
                min="5"
                step="5"
                placeholder="e.g., 100"
                className={errors.priceMin ? 'error' : ''}
                disabled={formData.negotiable}
              />
              {errors.priceMin && <span className="error-message">{errors.priceMin}</span>}
            </div>

            <div className="form-group half-width">
              <label htmlFor="priceMax">Price Range (Max) *</label>
              <input
                type="number"
                id="priceMax"
                name="priceMax"
                value={formData.priceMax}
                onChange={handleChange}
                min="5"
                step="5"
                placeholder="e.g., 500"
                className={errors.priceMax ? 'error' : ''}
                disabled={formData.negotiable}
              />
              {errors.priceMax && <span className="error-message">{errors.priceMax}</span>}
            </div>
          </div>

          <div className="form-group">
            <label>
              <input
                type="checkbox"
                name="negotiable"
                checked={formData.negotiable}
                onChange={(e) => setFormData(prev => ({ ...prev, negotiable: e.target.checked }))}
              />{' '}
              Negotiable
            </label>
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
            <label htmlFor="skills">Required Skills (comma separated)</label>
            <input
              type="text"
              id="skills"
              name="skills"
              value={formData.skills}
              onChange={handleChange}
              placeholder="e.g., React, Node.js, Figma, Copywriting"
            />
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
