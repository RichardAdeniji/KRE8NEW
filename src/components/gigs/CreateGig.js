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
    price: '',
    deliveryTime: '',
    requirements: ''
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
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
    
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
    
    if (!formData.price) {
      newErrors.price = 'Please set a price';
    } else if (isNaN(formData.price) || formData.price < 5) {
      newErrors.price = 'Minimum price is $5';
    }
    
    if (!formData.deliveryTime) {
      newErrors.deliveryTime = 'Please set a delivery time';
    } else if (isNaN(formData.deliveryTime) || formData.deliveryTime < 1) {
      newErrors.deliveryTime = 'Delivery time must be at least 1 day';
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
          ...formData,
          price: parseFloat(formData.price),
          deliveryTime: parseInt(formData.deliveryTime, 10)
        })
      });
      
      const data = await response.json();
      
      if (!response.ok) {
        throw new Error(data.message || 'Failed to create gig');
      }
      
      toast.success('Gig created successfully!');
      navigate(`/gigs/${data.gig.id}`);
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
              <label htmlFor="price">Budget ($) *</label>
              <div className="price-input">
                <span className="currency">$</span>
                <input
                  type="number"
                  id="price"
                  name="price"
                  value={formData.price}
                  onChange={handleChange}
                  min="5"
                  step="5"
                  placeholder="0.00"
                  className={errors.price ? 'error' : ''}
                />
              </div>
              {errors.price && <span className="error-message">{errors.price}</span>}
            </div>
            
            <div className="form-group half-width">
              <label htmlFor="deliveryTime">Deadline (Days) *</label>
              <input
                type="number"
                id="deliveryTime"
                name="deliveryTime"
                value={formData.deliveryTime}
                onChange={handleChange}
                min="1"
                placeholder="e.g., 7"
                className={errors.deliveryTime ? 'error' : ''}
              />
              {errors.deliveryTime && <span className="error-message">{errors.deliveryTime}</span>}
            </div>
          </div>
          
          <div className="form-group">
            <label htmlFor="requirements">Required Skills/Qualifications (Optional)</label>
            <textarea
              id="requirements"
              name="requirements"
              value={formData.requirements}
              onChange={handleChange}
              placeholder="List skills or qualifications you're looking for in applicants..."
              rows={4}
            />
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
