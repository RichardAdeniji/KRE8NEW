import React, { useState, useEffect, useRef } from 'react';
import { buildApiUrl } from '../utils/api';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import { useUser } from '../context/UserContext';
import './SignUp.css';

const SignUp = () => {
  const navigate = useNavigate();
  const { register, setUser, setIsAuthenticated } = useUser();
  
  const skillOptions = [
    'Graphic Design', 'Web Development', 'Mobile Development', 'UI/UX Design',
    'Content Writing', 'Copywriting', 'Video Editing', 'Photography',
    'Social Media Management', 'Digital Marketing', 'SEO', 'Animation',
    'Illustration', 'Brand Strategy', 'Product Management', 'Data Analysis',
    'Voice Over', 'Music Production', '3D Modeling', 'Game Development'
  ];

  const industryOptions = [
    'Technology', 'Media & Entertainment', 'Advertising & Marketing', 'Agency',
    'Startup', 'Corporate', 'E-commerce', 'Education', 'Finance', 'Healthcare',
    'Manufacturing', 'Real Estate', 'Retail', 'Telecommunications', 'Other'
  ];

  const companySizeOptions = [
    '1-10', '11-50', '51-200', '200+'
  ];

  const [currentStep, setCurrentStep] = useState(0); // Start at step 0 for user type selection
  const [formData, setFormData] = useState({
    fullName: '',
    username: '',
    email: '',
    phoneNumber: '',
    password: '',
    confirmPassword: '',
    userType: '', // Start empty - must be selected first
    primarySkill: '',
    secondarySkill: '',
    agreeToTerms: false,
    // Company-specific fields
    companyDescription: '',
    companyWebsite: '',
    companyIndustry: '',
    companySize: '',
    companyLocation: '',
    companyFoundedYear: ''
  });

  const [errors, setErrors] = useState({});
  const [isCheckingEmail, setIsCheckingEmail] = useState(false);
  const [isCheckingUsername, setIsCheckingUsername] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [companyLogo, setCompanyLogo] = useState(null);
  const [logoPreview, setLogoPreview] = useState(null);
  const emailCheckTimeout = useRef(null);
  const usernameCheckTimeout = useRef(null);

  const togglePasswordVisibility = () => {
    setShowPassword(!showPassword);
  };

  const toggleConfirmPasswordVisibility = () => {
    setShowConfirmPassword(!showConfirmPassword);
  };

  // Real-time email validation
  useEffect(() => {
    if (emailCheckTimeout.current) {
      clearTimeout(emailCheckTimeout.current);
    }

    if (formData.email && /\S+@\S+\.\S+/.test(formData.email)) {
      emailCheckTimeout.current = setTimeout(async () => {
        setIsCheckingEmail(true);
        try {
          const response = await fetch(buildApiUrl(`/auth/check-email?email=${encodeURIComponent(formData.email)}`));
          const data = await response.json();
          
          if (data.exists) {
            setErrors(prev => ({ ...prev, email: 'An account with this email already exists' }));
          } else {
            setErrors(prev => ({ ...prev, email: '' }));
          }
        } catch (error) {
          console.error('Error checking email:', error);
        } finally {
          setIsCheckingEmail(false);
        }
      }, 500); // Wait 500ms after user stops typing
    }

    return () => {
      if (emailCheckTimeout.current) {
        clearTimeout(emailCheckTimeout.current);
      }
    };
  }, [formData.email]);

  // Real-time username validation
  useEffect(() => {
    if (usernameCheckTimeout.current) {
      clearTimeout(usernameCheckTimeout.current);
    }

    if (formData.username && formData.username.length >= 3) {
      usernameCheckTimeout.current = setTimeout(async () => {
        setIsCheckingUsername(true);
        try {
          const response = await fetch(buildApiUrl(`/auth/check-username?username=${encodeURIComponent(formData.username)}`));
          const data = await response.json();
          
          if (data.exists) {
            setErrors(prev => ({ ...prev, username: 'This username is already taken' }));
          } else {
            setErrors(prev => ({ ...prev, username: '' }));
          }
        } catch (error) {
          console.error('Error checking username:', error);
        } finally {
          setIsCheckingUsername(false);
        }
      }, 500); // Wait 500ms after user stops typing
    }

    return () => {
      if (usernameCheckTimeout.current) {
        clearTimeout(usernameCheckTimeout.current);
      }
    };
  }, [formData.username]);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
    // Clear error for this field when user starts typing (except for email/username which are checked in real-time)
    if (errors[name] && name !== 'email' && name !== 'username') {
      setErrors(prev => ({ ...prev, [name]: '' }));
    }
  };

  const handleLogoUpload = (e) => {
    const file = e.target.files[0];
    if (file) {
      // Validate file type
      if (!file.type.match(/image\/(jpeg|png|gif|webp)/)) {
        setErrors(prev => ({ ...prev, companyLogo: 'Please upload a valid image file (JPEG, PNG, GIF, or WebP)' }));
        return;
      }
      // Validate file size (max 5MB)
      if (file.size > 5 * 1024 * 1024) {
        setErrors(prev => ({ ...prev, companyLogo: 'Logo must be less than 5MB' }));
        return;
      }
      setCompanyLogo(file);
      setLogoPreview(URL.createObjectURL(file));
      setErrors(prev => ({ ...prev, companyLogo: '' }));
    }
  };

  const handleLogoRemove = () => {
    setCompanyLogo(null);
    setLogoPreview(null);
    setErrors(prev => ({ ...prev, companyLogo: '' }));
  };

  const validateStep0 = () => {
    const newErrors = {};
    if (!formData.userType) {
      newErrors.userType = 'Please select whether you are a Talent or Company';
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const validateStep1 = () => {
    const newErrors = {};

    if (!formData.fullName.trim()) {
      newErrors.fullName = 'Full name is required';
    }

    if (!formData.username.trim()) {
      newErrors.username = 'Username is required';
    } else if (formData.username.length < 3) {
      newErrors.username = 'Username must be at least 3 characters';
    } else if (!/^[a-zA-Z0-9_]+$/.test(formData.username)) {
      newErrors.username = 'Username can only contain letters, numbers, and underscores';
    }

    if (!formData.email.trim()) {
      newErrors.email = 'Email is required';
    } else if (!/\S+@\S+\.\S+/.test(formData.email)) {
      newErrors.email = 'Email is invalid';
    }

    if (!formData.phoneNumber.trim()) {
      newErrors.phoneNumber = 'Phone number is required';
    } else if (!/^\+?[\d\s\-()]+$/.test(formData.phoneNumber)) {
      newErrors.phoneNumber = 'Phone number is invalid';
    }

    if (!formData.password) {
      newErrors.password = 'Password is required';
    } else if (formData.password.length < 8) {
      newErrors.password = 'Password must be at least 8 characters';
    }

    if (formData.password !== formData.confirmPassword) {
      newErrors.confirmPassword = 'Passwords do not match';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const validateStep2 = () => {
    const newErrors = {};

    // Only validate skills for non-company users
    if (formData.userType !== 'company') {
      if (!formData.primarySkill) {
        newErrors.primarySkill = 'Primary skill is required';
      }

      if (!formData.secondarySkill) {
        newErrors.secondarySkill = 'Secondary skill is required';
      }

      if (formData.primarySkill && formData.secondarySkill && formData.primarySkill === formData.secondarySkill) {
        newErrors.secondarySkill = 'Secondary skill must be different from primary skill';
      }
    }

    // Company-specific validations
    if (formData.userType === 'company') {
      if (!formData.companyDescription.trim()) {
        newErrors.companyDescription = 'Company description is required';
      } else if (formData.companyDescription.length < 20) {
        newErrors.companyDescription = 'Description must be at least 20 characters';
      }

      if (!formData.companyIndustry) {
        newErrors.companyIndustry = 'Industry is required';
      }

      if (!formData.companySize) {
        newErrors.companySize = 'Company size is required';
      }

      if (!formData.companyLocation.trim()) {
        newErrors.companyLocation = 'Location is required';
      }

      // Optional fields validation
      if (formData.companyWebsite && !/^(https?:\/\/)?([\da-z\.-]+)\.([a-z\.]{2,6})([\/\w \.-]*)*\/?$/.test(formData.companyWebsite)) {
        newErrors.companyWebsite = 'Please enter a valid website URL';
      }

      if (formData.companyFoundedYear && (formData.companyFoundedYear < 1800 || formData.companyFoundedYear > new Date().getFullYear())) {
        newErrors.companyFoundedYear = 'Please enter a valid year';
      }
    }

    if (!formData.agreeToTerms) {
      newErrors.agreeToTerms = 'You must agree to the terms and conditions';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleNext = (e) => {
    e.preventDefault();
    if (currentStep === 0 && validateStep0()) {
      setCurrentStep(1);
      setErrors({});
    } else if (currentStep === 1 && validateStep1()) {
      setCurrentStep(2);
      setErrors({});
    }
  };

  const handleBack = () => {
    if (currentStep > 0) {
      setCurrentStep(currentStep - 1);
      setErrors({});
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (validateStep2()) {
      // Show loading toast
      const loadingToast = toast.loading('Creating your account...');

      // Remove confirmPassword before saving (don't store it)
      const { confirmPassword, ...userDataToSave } = formData;

      // Register user via API
      const result = await register(userDataToSave);

      // Dismiss loading toast
      toast.dismiss(loadingToast);

      if (result.success) {
        console.log('Account created:', result.user);

        // Handle company logo upload after successful registration
        if (formData.userType === 'company' && companyLogo) {
          try {
            const logoFormData = new FormData();
            logoFormData.append('logo', companyLogo);

            const token = localStorage.getItem('kre8_token');
            const logoResponse = await fetch(buildApiUrl('/users/upload-company-logo'), {
              method: 'POST',
              headers: {
                'Authorization': `Bearer ${token}`
              },
              body: logoFormData
            });

            if (logoResponse.ok) {
              toast.success('Company account created with logo!');
            } else {
              toast.warn('Account created, but logo upload failed. You can add it later.');
            }
          } catch (logoError) {
            console.error('Logo upload error:', logoError);
            toast.warn('Account created, but logo upload failed. You can add it later.');
          }
        } else {
          toast.success('Account created successfully!');
        }

        setTimeout(() => navigate('/profile'), 1500);
      } else {
        toast.error(result.message || 'Registration failed. Please try again.');
      }
    }
  };

  return (
    <div className="signup-page">
      <div className="signup-card">
        <div className="signup-header">
          <h1 className="signup-heading">Create your account</h1>
          <p className="signup-subheading">
            Already have an account? <Link to="/login">Login</Link>
          </p>
        </div>

        <div className="step-indicator">
          <div className={`step ${currentStep >= 0 ? 'active' : ''}`}>
            <span>Choose Type</span>
          </div>
          <div className="step-line"></div>
          <div className={`step ${currentStep >= 1 ? 'active' : ''}`}>
            <span>Account Info</span>
          </div>
          <div className="step-line"></div>
          <div className={`step ${currentStep >= 2 ? 'active' : ''}`}>
            <span>Profile Setup</span>
          </div>
        </div>

        <h3 className="form-title">
          {currentStep === 0 
            ? 'Welcome to KRE8' 
            : currentStep === 1 
            ? 'Create Your Account' 
            : formData.userType === 'company'
            ? 'Complete Your Company Profile'
            : 'Complete Your Freelancer Profile'}
        </h3>
        
        <form onSubmit={currentStep < 2 ? handleNext : handleSubmit} className="signup-form">
              {currentStep === 0 && (
                <>
              <div className="form-group">
                <label>I want to join as:</label>
                <div className="radio-group">
                  <label className={`radio-label ${formData.userType === 'freelancer' ? 'selected' : ''}`}>
                    <input
                      type="radio"
                      name="userType"
                      value="freelancer"
                      checked={formData.userType === 'freelancer'}
                      onChange={handleChange}
                    />
                    <div className="radio-label-content">
                      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/>
                        <circle cx="12" cy="7" r="4"/>
                      </svg>
                      <strong>Talent</strong>
                      <small>Offer your services and find clients</small>
                    </div>
                  </label>
                  <label className={`radio-label ${formData.userType === 'company' ? 'selected' : ''}`}>
                    <input
                      type="radio"
                      name="userType"
                      value="company"
                      checked={formData.userType === 'company'}
                      onChange={handleChange}
                    />
                    <div className="radio-label-content">
                      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <rect x="2" y="7" width="20" height="14" rx="2" ry="2"/>
                        <path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/>
                      </svg>
                      <strong>Company</strong>
                      <small>Find talent and post projects</small>
                    </div>
                  </label>
                </div>
                {errors.userType && <span className="error-message">{errors.userType}</span>}
              </div>
                </>
              )}

              {currentStep === 1 && (
                <>
              <div className="form-group">
                <label htmlFor="fullName">
                  {formData.userType === 'company' ? 'Company/Contact Name' : 'Full Name'}
                </label>
                <input
                  type="text"
                  id="fullName"
                  name="fullName"
                  value={formData.fullName}
                  onChange={handleChange}
                  placeholder={
                    formData.userType === 'company' 
                      ? "Enter company or contact name" 
                      : "Enter your full name"
                  }
                  className={errors.fullName ? 'error' : ''}
                />
                {errors.fullName && <span className="error-message">{errors.fullName}</span>}
              </div>

              <div className="form-group">
                <label htmlFor="username">Username</label>
                <input
                  type="text"
                  id="username"
                  name="username"
                  value={formData.username}
                  onChange={handleChange}
                  placeholder="Choose a unique username"
                  className={errors.username ? 'error' : ''}
                />
                {isCheckingUsername && <span className="checking-message">Checking availability...</span>}
                {!isCheckingUsername && errors.username && <span className="error-message"> {errors.username}</span>}
              </div>

              <div className="form-group">
                <label htmlFor="email">Email Address</label>
                <input
                  type="email"
                  id="email"
                  name="email"
                  value={formData.email}
                  onChange={handleChange}
                  placeholder="Enter your email"
                  className={errors.email ? 'error' : ''}
                />
                {isCheckingEmail && <span className="checking-message">Checking availability...</span>}
                {!isCheckingEmail && errors.email && <span className="error-message"> {errors.email}</span>}
              </div>

              <div className="form-group">
                <label htmlFor="phoneNumber">Phone Number</label>
                <input
                  type="tel"
                  id="phoneNumber"
                  name="phoneNumber"
                  value={formData.phoneNumber}
                  onChange={handleChange}
                  placeholder="Enter your phone number"
                  className={errors.phoneNumber ? 'error' : ''}
                />
                {errors.phoneNumber && <span className="error-message">{errors.phoneNumber}</span>}
              </div>

              <div className="form-group">
                <label htmlFor="password">Password</label>
                <div className="password-input">
                  <input
                    type={showPassword ? "text" : "password"}
                    id="password"
                    name="password"
                    value={formData.password}
                    onChange={handleChange}
                    placeholder="Create a password (min. 8 characters)"
                    className={errors.password ? 'error' : ''}
                  />
                  <button className="password-toggle" type="button" onClick={togglePasswordVisibility} aria-label="Toggle password visibility">
                    {showPassword ? (
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" />
                        <line x1="1" y1="1" x2="23" y2="23" />
                      </svg>
                    ) : (
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8S1 12 1 12z" />
                        <circle cx="12" cy="12" r="3" />
                      </svg>
                    )}
                  </button>
                </div>
                {errors.password && <span className="error-message">{errors.password}</span>}
              </div>

              <div className="form-group">
                <label htmlFor="confirmPassword">Confirm Password</label>
                <div className="password-input">
                  <input
                    type={showConfirmPassword ? "text" : "password"}
                    id="confirmPassword"
                    name="confirmPassword"
                    value={formData.confirmPassword}
                    onChange={handleChange}
                    placeholder="Confirm your password"
                    className={errors.confirmPassword ? 'error' : ''}
                  />
                  <button className="password-toggle" type="button" onClick={toggleConfirmPasswordVisibility} aria-label="Toggle confirm password visibility">
                    {showConfirmPassword ? (
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" />
                        <line x1="1" y1="1" x2="23" y2="23" />
                      </svg>
                    ) : (
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8S1 12 1 12z" />
                        <circle cx="12" cy="12" r="3" />
                      </svg>
                    )}
                  </button>
                </div>
                {errors.confirmPassword && <span className="error-message">{errors.confirmPassword}</span>}
              </div>

                </>
              )}

              {currentStep === 2 && (
                <>
              {formData.userType !== 'company' && (
                <>
                <div className="form-group">
                  <label htmlFor="primarySkill">Primary Skill</label>
                  <input
                    type="text"
                    id="primarySkill"
                    name="primarySkill"
                    value={formData.primarySkill}
                    onChange={handleChange}
                    placeholder="Enter your primary skill (e.g., Graphic Design, Web Development)"
                    className={errors.primarySkill ? 'error' : ''}
                  />
                  {errors.primarySkill && <span className="error-message">{errors.primarySkill}</span>}
                </div>

                <div className="form-group">
                  <label htmlFor="secondarySkill">Secondary Skill</label>
                  <input
                    type="text"
                    id="secondarySkill"
                    name="secondarySkill"
                    value={formData.secondarySkill}
                    onChange={handleChange}
                    placeholder="Enter your secondary skill (e.g., Content Writing, Video Editing)"
                    className={errors.secondarySkill ? 'error' : ''}
                  />
                  {errors.secondarySkill && <span className="error-message">{errors.secondarySkill}</span>}
                </div>
                </>
              )}

              {formData.userType === 'company' && (
                <>
                <div className="form-group">
                  <label>Company Logo (Optional)</label>
                  <div className="logo-upload-container">
                    {logoPreview ? (
                      <div className="logo-preview">
                        <img src={logoPreview} alt="Company logo preview" />
                        <button type="button" onClick={handleLogoRemove} className="remove-logo-btn">
                          Remove
                        </button>
                      </div>
                    ) : (
                      <div className="logo-upload-area">
                        <input
                          type="file"
                          id="companyLogo"
                          accept="image/jpeg,image/png,image/gif,image/webp"
                          onChange={handleLogoUpload}
                          className="logo-input"
                        />
                        <label htmlFor="companyLogo" className="logo-upload-label">
                          <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <rect x="3" y="3" width="18" height="18" rx="2" ry="2"/>
                            <circle cx="8.5" cy="8.5" r="1.5"/>
                            <polyline points="21 15 16 10 5 21"/>
                          </svg>
                          <span>Upload Logo</span>
                          <small>JPEG, PNG, GIF, WebP (max 5MB)</small>
                        </label>
                      </div>
                    )}
                  </div>
                  {errors.companyLogo && <span className="error-message">{errors.companyLogo}</span>}
                </div>

                <div className="form-group">
                  <label htmlFor="companyDescription">Company Description *</label>
                  <textarea
                    id="companyDescription"
                    name="companyDescription"
                    value={formData.companyDescription}
                    onChange={handleChange}
                    placeholder="Tell us about your company, what you do, and what makes you unique..."
                    rows="4"
                    className={errors.companyDescription ? 'error' : ''}
                  />
                  {errors.companyDescription && <span className="error-message">{errors.companyDescription}</span>}
                </div>

                <div className="form-group">
                  <label htmlFor="companyWebsite">Website (Optional)</label>
                  <input
                    type="url"
                    id="companyWebsite"
                    name="companyWebsite"
                    value={formData.companyWebsite}
                    onChange={handleChange}
                    placeholder="https://yourcompany.com"
                    className={errors.companyWebsite ? 'error' : ''}
                  />
                  {errors.companyWebsite && <span className="error-message">{errors.companyWebsite}</span>}
                </div>

                <div className="form-group">
                  <label htmlFor="companyIndustry">Industry *</label>
                  <select
                    id="companyIndustry"
                    name="companyIndustry"
                    value={formData.companyIndustry}
                    onChange={handleChange}
                    className={errors.companyIndustry ? 'error' : ''}
                  >
                    <option value="">Select your industry</option>
                    {industryOptions.map(industry => (
                      <option key={industry} value={industry}>{industry}</option>
                    ))}
                  </select>
                  {errors.companyIndustry && <span className="error-message">{errors.companyIndustry}</span>}
                </div>

                <div className="form-group">
                  <label htmlFor="companySize">Company Size *</label>
                  <select
                    id="companySize"
                    name="companySize"
                    value={formData.companySize}
                    onChange={handleChange}
                    className={errors.companySize ? 'error' : ''}
                  >
                    <option value="">Select company size</option>
                    {companySizeOptions.map(size => (
                      <option key={size} value={size}>{size} employees</option>
                    ))}
                  </select>
                  {errors.companySize && <span className="error-message">{errors.companySize}</span>}
                </div>

                <div className="form-group">
                  <label htmlFor="companyLocation">Location *</label>
                  <input
                    type="text"
                    id="companyLocation"
                    name="companyLocation"
                    value={formData.companyLocation}
                    onChange={handleChange}
                    placeholder="City, Country (e.g., Lagos, Nigeria)"
                    className={errors.companyLocation ? 'error' : ''}
                  />
                  {errors.companyLocation && <span className="error-message">{errors.companyLocation}</span>}
                </div>

                <div className="form-group">
                  <label htmlFor="companyFoundedYear">Year Founded (Optional)</label>
                  <input
                    type="number"
                    id="companyFoundedYear"
                    name="companyFoundedYear"
                    value={formData.companyFoundedYear}
                    onChange={handleChange}
                    placeholder="e.g., 2015"
                    min="1800"
                    max={new Date().getFullYear()}
                    className={errors.companyFoundedYear ? 'error' : ''}
                  />
                  {errors.companyFoundedYear && <span className="error-message">{errors.companyFoundedYear}</span>}
                </div>
                </>
              )}

              <div className="form-group checkbox-group">
                <label className="checkbox-label">
                  <input
                    type="checkbox"
                    name="agreeToTerms"
                    checked={formData.agreeToTerms}
                    onChange={handleChange}
                  />
                  <span>
                    I agree to the <Link to="/terms" target="_blank">Terms of Service</Link> and <Link to="/privacy" target="_blank">Privacy Policy</Link>
                  </span>
                </label>
                {errors.agreeToTerms && <span className="error-message">{errors.agreeToTerms}</span>}
              </div>
                </>
              )}

              <div className="form-actions">
                {currentStep > 0 && (
                  <button type="button" onClick={handleBack} className="back-btn">
                    Back
                  </button>
                )}
                <button type="submit" className="submit-btn">
                  {currentStep === 0 ? 'Continue' : currentStep === 1 ? 'Next' : 'Create Account'}
                </button>
              </div>
            </form>

        <p className="terms-text">
          By signing up, you agree to our <a href="#terms">Terms of Service</a> and <a href="#privacy">Privacy Policy</a>.
        </p>

        <div className="back-row">
          <Link to="/" className="back-link">&larr; Back to homepage</Link>
        </div>
      </div>
    </div>
  );
};

export default SignUp;
