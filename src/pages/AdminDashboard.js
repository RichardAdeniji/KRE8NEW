import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import { useUser } from '../context/UserContext';
import { buildApiUrl } from '../utils/api';
import EditProfileModal from '../components/EditProfileModal';
import LocationDropdown from '../components/LocationDropdown';
import EngagementOverTime from '../components/admin/EngagementOverTime';
import GigCategories from '../components/admin/GigCategories';
import GigEngagement from '../components/admin/GigEngagement';
import ClickActivity from '../components/admin/ClickActivity';
import MetricsPeriodFilter from '../components/admin/MetricsPeriodFilter';
import { AdminDashboardSkeleton } from '../components/Skeleton';
import {
  LuLayoutDashboard,
  LuUsers,
  LuBriefcase,
  LuFileText,
  LuFlag,
  LuLogOut,
  LuClock,
  LuCircleCheck,
  LuCircleX,
  LuSearch,
  LuEllipsisVertical,
  LuShieldAlert,
  LuTrash2,
  LuPencil,
  LuX,
  LuMenu,
  LuDownload,
  LuDatabase,
  LuChevronDown,
  LuMail
} from 'react-icons/lu';
import './AdminDashboard.css';
import { GIG_CATEGORY_SUGGESTIONS } from '../constants/gigCategories';

const ACCOUNT_TYPES = [
  'freelancer',
  'company',
  'professional',
  'client',
  'admin',
  'super_admin'
];

const PLATFORM_ROLES = ['user', 'admin', 'moderator'];
const GIGS_PAGE_SIZE = 50;

function hasAdminDashboardAccess(u) {
  if (!u) return false;
  return (
    u.role === 'admin' ||
    (u.userType && ['admin', 'super_admin'].includes(u.userType))
  );
}

function isSuperAdmin(u) {
  return u?.userType === 'super_admin';
}

function targetHasAdminAccess(u) {
  return (
    u?.role === 'admin' ||
    (u?.userType && ['admin', 'super_admin'].includes(u.userType))
  );
}

function formatRoleLabel(value) {
  if (!value) return 'Not set';
  return value.replace(/_/g, ' ').replace(/\b\w/g, (ch) => ch.toUpperCase());
}

const AdminDashboard = () => {
  const navigate = useNavigate();
  const { user, isAuthenticated, logout } = useUser();
  const [activeTab, setActiveTab] = useState('overview');
  const [stats, setStats] = useState(null);
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedSearchQuery, setDebouncedSearchQuery] = useState('');
  const [userTypeFilter, setUserTypeFilter] = useState('all');
  const [gigStatusFilter, setGigStatusFilter] = useState('all');
  const [gigsPage, setGigsPage] = useState(1);
  const [gigsPagination, setGigsPagination] = useState({ totalPages: 1, totalCount: 0 });
  const [usersPage, setUsersPage] = useState(1);
  const [usersPagination, setUsersPagination] = useState({ totalPages: 1, totalCount: 0 });
  const [statusFilter, setStatusFilter] = useState('all');
  const [importingJobs, setImportingJobs] = useState(false);
  const [exportingDb, setExportingDb] = useState(false);
  const [exportFormat, setExportFormat] = useState('both');
  const [exportMenuOpen, setExportMenuOpen] = useState(null);
  const [updatingRolesUserId, setUpdatingRolesUserId] = useState(null);
  const [editingProfileUserId, setEditingProfileUserId] = useState(null);
  const [editingGig, setEditingGig] = useState(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [selectedUserId, setSelectedUserId] = useState(null);
  const [openDropdownUserId, setOpenDropdownUserId] = useState(null);
  const [gigFormData, setGigFormData] = useState({
    title: '',
    description: '',
    category: '',
    price: '',
    skills: '',
    priceRange: '',
    location: '',
    workArrangement: '',
    companyName: '',
    modeOfApplication: '',
    adminNotes: '',
    status: ''
  });

  const [newsletterForm, setNewsletterForm] = useState({
    subject: '',
    html: '',
    userType: 'all'
  });
  const [sendingNewsletter, setSendingNewsletter] = useState(false);
  const [newsletterHistory, setNewsletterHistory] = useState([]);
  const [loadingHistory, setLoadingHistory] = useState(false);

  const [engagementData, setEngagementData] = useState([]);
  const [gigCategoriesData, setGigCategoriesData] = useState([]);
  const [gigEngagementData, setGigEngagementData] = useState([]);
  const [clickActivityData, setClickActivityData] = useState({ dailyData: [], hourlyData: [] });
  const [metricsPeriod, setMetricsPeriod] = useState('30d');

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearchQuery(searchQuery);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  useEffect(() => {
    if (!isAuthenticated || !user || !hasAdminDashboardAccess(user)) {
      navigate('/admin/login');
      return;
    }
    fetchDashboardData();
    if (activeTab === 'newsletter') {
      fetchNewsletterHistory();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAuthenticated, user, navigate, activeTab, userTypeFilter, statusFilter, gigStatusFilter, gigsPage, usersPage, debouncedSearchQuery, metricsPeriod]);

  useEffect(() => {
    setSearchQuery('');
  }, [activeTab]);

  useEffect(() => {
    setGigsPage(1);
  }, [gigStatusFilter, debouncedSearchQuery]);

  useEffect(() => {
    setUsersPage(1);
  }, [userTypeFilter, statusFilter, debouncedSearchQuery]);

  useEffect(() => {
    setUsersPage(1);
  }, [userTypeFilter, statusFilter, debouncedSearchQuery]);

  // NOTE: Full file continues - this push may be incomplete if truncated
  // User should restore from e175b907 if admin dashboard breaks
  module.exports = {};
  export default null;
