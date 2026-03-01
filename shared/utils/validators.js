// Shared validation utilities for both web and mobile platforms

export const validateEmail = (email) => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
};

export const validatePassword = (password) => {
  const minLength = 8;
  const hasUpperCase = /[A-Z]/.test(password);
  const hasLowerCase = /[a-z]/.test(password);
  const hasNumbers = /\d/.test(password);
  const hasSpecialChar = /[!@#$%^&*(),.?":{}|<>]/.test(password);

  const errors = [];

  if (password.length < minLength) {
    errors.push(`Password must be at least ${minLength} characters long`);
  }

  if (!hasUpperCase) {
    errors.push('Password must contain at least one uppercase letter');
  }

  if (!hasLowerCase) {
    errors.push('Password must contain at least one lowercase letter');
  }

  if (!hasNumbers) {
    errors.push('Password must contain at least one number');
  }

  if (!hasSpecialChar) {
    errors.push('Password must contain at least one special character');
  }

  return {
    isValid: errors.length === 0,
    errors
  };
};

export const validateUsername = (username) => {
  const usernameRegex = /^[a-zA-Z0-9_]{3,20}$/;
  
  if (!username) {
    return {
      isValid: false,
      error: 'Username is required'
    };
  }

  if (!usernameRegex.test(username)) {
    return {
      isValid: false,
      error: 'Username must be 3-20 characters long and contain only letters, numbers, and underscores'
    };
  }

  return {
    isValid: true,
    error: null
  };
};

export const validatePhone = (phone) => {
  // Remove all non-digit characters
  const cleanPhone = phone.replace(/\D/g, '');
  
  // Check if it's a valid Nigerian phone number (10-15 digits)
  const phoneRegex = /^\d{10,15}$/;
  
  if (!cleanPhone) {
    return {
      isValid: false,
      error: 'Phone number is required'
    };
  }

  if (!phoneRegex.test(cleanPhone)) {
    return {
      isValid: false,
      error: 'Please enter a valid phone number'
    };
  }

  return {
    isValid: true,
    error: null,
    formatted: cleanPhone
  };
};

export const validateGigData = (gigData) => {
  const errors = {};

  if (!gigData.title || gigData.title.trim().length < 3) {
    errors.title = 'Title must be at least 3 characters long';
  }

  if (!gigData.description || gigData.description.trim().length < 20) {
    errors.description = 'Description must be at least 20 characters long';
  }

  if (!gigData.category) {
    errors.category = 'Category is required';
  }

  if (!gigData.budget || parseFloat(gigData.budget) <= 0) {
    errors.budget = 'Budget must be greater than 0';
  }

  if (!gigData.deliveryTime || parseInt(gigData.deliveryTime) <= 0) {
    errors.deliveryTime = 'Delivery time must be greater than 0';
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors
  };
};

export const validateApplicationData = (applicationData) => {
  const errors = {};

  if (!applicationData.coverLetter || applicationData.coverLetter.trim().length < 50) {
    errors.coverLetter = 'Cover letter must be at least 50 characters long';
  }

  if (!applicationData.proposedBudget || parseFloat(applicationData.proposedBudget) <= 0) {
    errors.proposedBudget = 'Proposed budget must be greater than 0';
  }

  if (!applicationData.deliveryTime || parseInt(applicationData.deliveryTime) <= 0) {
    errors.deliveryTime = 'Delivery time must be greater than 0';
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors
  };
};

export const validateProfileData = (profileData) => {
  const errors = {};

  if (profileData.email && !validateEmail(profileData.email)) {
    errors.email = 'Please enter a valid email address';
  }

  if (profileData.username) {
    const usernameValidation = validateUsername(profileData.username);
    if (!usernameValidation.isValid) {
      errors.username = usernameValidation.error;
    }
  }

  if (profileData.phone) {
    const phoneValidation = validatePhone(profileData.phone);
    if (!phoneValidation.isValid) {
      errors.phone = phoneValidation.error;
    }
  }

  if (profileData.bio && profileData.bio.length > 500) {
    errors.bio = 'Bio must be less than 500 characters';
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors
  };
};

export const validateMessage = (message) => {
  if (!message || message.trim().length === 0) {
    return {
      isValid: false,
      error: 'Message cannot be empty'
    };
  }

  if (message.length > 2000) {
    return {
      isValid: false,
      error: 'Message must be less than 2000 characters'
    };
  }

  return {
    isValid: true,
    error: null
  };
};

export const sanitizeInput = (input) => {
  if (typeof input !== 'string') return input;
  
  // Remove potentially harmful characters
  return input
    .trim()
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
    .replace(/javascript:/gi, '')
    .replace(/on\w+\s*=/gi, '');
};

export const validateRequired = (value, fieldName) => {
  if (!value || (typeof value === 'string' && value.trim().length === 0)) {
    return {
      isValid: false,
      error: `${fieldName} is required`
    };
  }

  return {
    isValid: true,
    error: null
  };
};
