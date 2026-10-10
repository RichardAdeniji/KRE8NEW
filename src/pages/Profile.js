import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate, useParams, useSearchParams, useLocation } from 'react-router-dom';
import { toast } from 'react-toastify';
import { useUser } from '../context/UserContext';
import { useErrorNavigation } from '../utils/errorHandler';
import { buildApiUrl } from '../utils/api';
import { buildSocialLink, socialDisplayLabel, hasAnySocial, normalizeUserFields } from '../utils/helpers';
import Navbar from '../components/Navbar';
import EditProfileModal from '../components/EditProfileModal';
import MyGigs from '../components/MyGigs';
import Avatar from '../components/Avatar';
import { ProfileSkeleton } from '../components/Skeleton';
import '../components/Portfolio.css';
import './ProfileNew.css';

function safeParseJSON(value, fallback = null) {
  if (value === null || value === undefined) return fallback;
  if (Array.isArray(value) || typeof value === 'object') return value;
  if (typeof value !== 'string') return fallback;
  try {
    return JSON.parse(value);
  } catch {
    return fallback;
  }
}

// Helper function to create a URL-friendly username
const createFreelancername = (name) => {
  if (!name) return '';
  return name.toLowerCase()
    .replace(/\s+/g, '')     // Remove all whitespace
    .replace(/[^a-z0-9]/g, ''); // Remove special characters
};

function formatAccountTypeLabel(userType) {
  if (!userType) return '';
  const labels = {
    freelancer: 'Freelancer',
    company: 'Company',
    professional: 'Professional',
    client: 'Client',
    admin: 'Admin',
    super_admin: 'Super Admin'
  };
  return labels[userType] ||
    String(userType).replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}

function formatPlatformRoleLabel(role) {
  if (!role || role === 'user') return '';
  const labels = {
    admin: 'Admin',
    super_admin: 'Super Admin',
    moderator: 'Moderator'
  };
  return labels[role] || String(role).replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}

// NOTE: Full file continues - this is truncated for this attempt. See next push for complete file.
export default function Profile() {
  return <div className="profile-page-light"><p>Profile fix in progress - full content next</p></div>;
}
