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
import AdminDropSales from '../components/admin/AdminDropSales';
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
  LuMail,
  LuPackage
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
  }, [isAuthenticated, user, navigate, activeTab, userTypeFilter, gigStatusFilter, gigsPage, debouncedSearchQuery, metricsPeriod, statusFilter, usersPage]);

  useEffect(() => {
    setSearchQuery('');
  }, [activeTab]);

  useEffect(() => {
    setGigsPage(1);
  }, [gigStatusFilter, debouncedSearchQuery]);

  useEffect(() => {
    setUsersPage(1);
  }, [userTypeFilter, statusFilter, debouncedSearchQuery]);

  const fetchDashboardData = async () => {
    const isInitialLoad = !stats;
    if (isInitialLoad) setLoading(true);
    try {
      const token = localStorage.getItem('kre8_token');
      const statsRes = await fetch(buildApiUrl(`/admin/stats?period=${metricsPeriod}`), {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const statsData = await statsRes.json();
      if (statsData.success) setStats(statsData.stats);

      if (activeTab === 'overview') {
        const [engagementRes, categoriesRes, engagementGigsRes, clickRes] = await Promise.all([
          fetch(buildApiUrl(`/admin/engagement-over-time?period=${metricsPeriod}`), {
            headers: { 'Authorization': `Bearer ${token}` }
          }),
          fetch(buildApiUrl(`/admin/gig-categories?period=${metricsPeriod}`), {
            headers: { 'Authorization': `Bearer ${token}` }
          }),
          fetch(buildApiUrl(`/admin/gig-engagement?period=${metricsPeriod}`), {
            headers: { 'Authorization': `Bearer ${token}` }
          }),
          fetch(buildApiUrl(`/admin/click-activity?period=${metricsPeriod}`), {
            headers: { 'Authorization': `Bearer ${token}` }
          })
        ]);
        const engagementJson = await engagementRes.json();
        if (engagementJson.success) setEngagementData(engagementJson.data);
        const categoriesJson = await categoriesRes.json();
        if (categoriesJson.success) setGigCategoriesData(categoriesJson.data);
        const gigsJson = await engagementGigsRes.json();
        if (gigsJson.success) setGigEngagementData(gigsJson.data);
        const clickJson = await clickRes.json();
        if (clickJson.success) setClickActivityData({
          dailyData: clickJson.dailyData,
          hourlyData: clickJson.hourlyData
        });
      }

      if (activeTab === 'users') {
        const usersParams = new URLSearchParams();
        usersParams.set('page', usersPage.toString());
        usersParams.set('limit', '50');
        if (userTypeFilter !== 'all') usersParams.set('role', userTypeFilter);
        if (statusFilter !== 'all') usersParams.set('status', statusFilter);
        if (debouncedSearchQuery) usersParams.set('search', debouncedSearchQuery);
        const res = await fetch(buildApiUrl(`/admin/users?${usersParams}`), {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        const json = await res.json();
        if (res.ok && json.success) {
          setData(json.users || []);
          setUsersPagination({
            totalPages: json.totalPages || 1,
            totalCount: json.totalCount ?? 0
          });
        } else {
          toast.error(json.message || 'Failed to load users');
          setData([]);
          setUsersPagination({ totalPages: 1, totalCount: 0 });
        }
      } else if (activeTab === 'gigs') {
        const gigsParams = new URLSearchParams();
        if (!debouncedSearchQuery) {
          gigsParams.set('page', gigsPage.toString());
          gigsParams.set('limit', GIGS_PAGE_SIZE.toString());
        }
        if (gigStatusFilter !== 'all') gigsParams.set('status', gigStatusFilter);
        if (debouncedSearchQuery) gigsParams.set('search', debouncedSearchQuery);
        const res = await fetch(buildApiUrl(`/admin/gigs?${gigsParams}`), {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        const json = await res.json();
        if (json.success) {
          setData(json.gigs);
          setGigsPagination({
            totalPages: debouncedSearchQuery ? 1 : (json.totalPages || 1),
            totalCount: json.totalCount ?? json.gigs?.length ?? 0
          });
        }
      } else if (activeTab === 'applications') {
        const res = await fetch(buildApiUrl('/admin/applications'), {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        const json = await res.json();
        if (json.success) setData(json.applications);
      } else if (activeTab === 'moderation') {
        const res = await fetch(buildApiUrl('/admin/reports'), {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        const json = await res.json();
        if (json.success) setData(json.reports);
      }
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  const patchUserRoles = async (targetUserId, body) => {
    setUpdatingRolesUserId(targetUserId);
    try {
      const token = localStorage.getItem('kre8_token');
      const res = await fetch(buildApiUrl(`/admin/users/${targetUserId}/roles`), {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify(body)
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        toast.error(json.message || 'Failed to update roles');
        return;
      }
      toast.success(json.message || 'Roles updated');
      setData((prev) => prev.map((row) => row.id === targetUserId ? { ...row, ...json.user } : row));
    } catch {
      toast.error('Network error. Please try again.');
    } finally {
      setUpdatingRolesUserId(null);
    }
  };

  const suspendUser = async (targetUserId) => {
    const reason = window.prompt('Reason for suspension (optional):', '') || '';
    try {
      const token = localStorage.getItem('kre8_token');
      const res = await fetch(buildApiUrl(`/admin/users/${targetUserId}/suspend`), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ reason })
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        toast.error(json.message || 'Failed to suspend user');
        return;
      }
      toast.success(json.message || 'User suspended');
      fetchDashboardData();
    } catch {
      toast.error('Network error. Please try again.');
    }
  };

  const activateUser = async (targetUserId) => {
    try {
      const token = localStorage.getItem('kre8_token');
      const res = await fetch(buildApiUrl(`/admin/users/${targetUserId}/activate`), {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` }
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        toast.error(json.message || 'Failed to activate user');
        return;
      }
      toast.success(json.message || 'User activated');
      fetchDashboardData();
    } catch {
      toast.error('Network error. Please try again.');
    }
  };

  const deleteUser = async (targetUserId) => {
    const confirmed = window.confirm('Are you sure you want to delete this user account? This action cannot be undone and will permanently delete all user data including profile, gigs, applications, and messages.');
    if (!confirmed) return;
    try {
      const token = localStorage.getItem('kre8_token');
      const res = await fetch(buildApiUrl(`/admin/users/${targetUserId}`), {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        toast.error(json.message || 'Failed to delete user');
        return;
      }
      toast.success(json.message || 'User deleted successfully');
      fetchDashboardData();
    } catch {
      toast.error('Network error. Please try again.');
    }
  };

  const adminUpdateProfile = async (formData) => {
    try {
      const token = localStorage.getItem('kre8_token');
      const res = await fetch(buildApiUrl(`/admin/users/${editingProfileUserId}/profile`), {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(formData)
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        toast.error(json.message || 'Failed to update profile');
        return { success: false, message: json.message };
      }
      toast.success(json.message || 'Profile updated');
      fetchDashboardData();
      setEditingProfileUserId(null);
      return { success: true };
    } catch {
      toast.error('Network error. Please try again.');
      return { success: false };
    }
  };

  const deleteGigAsAdmin = async (gigId) => {
    const ok = window.confirm('Delete this gig permanently? This cannot be undone.');
    if (!ok) return;
    try {
      const token = localStorage.getItem('kre8_token');
      const res = await fetch(buildApiUrl(`/admin/gigs/${gigId}`), {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        toast.error(json.message || 'Failed to delete gig');
        return;
      }
      toast.success(json.message || 'Gig deleted');
      setData((prev) => prev.filter((g) => g.id !== gigId));
    } catch {
      toast.error('Network error. Please try again.');
    }
  };

  const updateGigStatus = async (gigId, status, reason = '') => {
    try {
      const token = localStorage.getItem('kre8_token');
      const res = await fetch(buildApiUrl(`/admin/gigs/${gigId}`), {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ status, reason })
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        toast.error(json.message || 'Failed to update gig status');
        return;
      }
      toast.success(json.message || `Gig ${status} successfully`);
      fetchDashboardData();
    } catch {
      toast.error('Network error. Please try again.');
    }
  };

  const triggerImport = async () => {
    setImportingJobs(true);
    try {
      const token = localStorage.getItem('kre8_token');
      const res = await fetch(buildApiUrl('/import'), {
        headers: { Authorization: `Bearer ${token}` }
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        toast.error(json.message || 'Failed to import jobs');
        return;
      }
      toast.success(`Import complete! Imported: ${json.data?.importedCount || 0} jobs`);
      fetchDashboardData();
    } catch {
      toast.error('Network error. Please try again.');
    } finally {
      setImportingJobs(false);
    }
  };

  const triggerExport = async (format) => {
    setExportingDb(true);
    setExportMenuOpen(null);
    try {
      const token = localStorage.getItem('kre8_token');
      const url = buildApiUrl(`/admin/export?type=${encodeURIComponent(format)}`);
      const res = await fetch(url, { headers: { Authorization: `Bearer ${token}` } });
      if (!res.ok) {
        let errMsg = 'Export failed';
        try {
          const json = await res.json();
          errMsg = json?.message || errMsg;
        } catch (_) {}
        toast.error(errMsg);
        return;
      }
      const disposition = res.headers.get('Content-Disposition') || '';
      const match = disposition.match(/filename="?([^"]+)"?/);
      const blob = await res.blob();
      const objectUrl = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = objectUrl;
      if (match?.[1]) a.download = match[1];
      else {
        const extension = format === 'both' ? 'zip' : format;
        a.download = `kre8-db-export-${Date.now()}.${extension}`;
      }
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(objectUrl), 10000);
      const fmtLabel = format === 'both' ? 'JSON + SQL (ZIP)' : format.toUpperCase();
      toast.success(`Database exported successfully (${fmtLabel})`);
    } catch (err) {
      console.error('Export error:', err);
      toast.error('Network error while exporting. Please try again.');
    } finally {
      setExportingDb(false);
    }
  };

  const openEditGigModal = (gig) => {
    setEditingGig(gig);
    setGigFormData({
      title: gig.title || '',
      description: gig.description || '',
      category: gig.category || '',
      price: gig.price?.toString() || '',
      skills: gig.skills || '',
      priceRange: gig.priceRange || '',
      location: gig.location || '',
      workArrangement: gig.workArrangement || '',
      companyName: gig.companyName || '',
      modeOfApplication: gig.modeOfApplication || '',
      adminNotes: gig.adminNotes || '',
      status: gig.status || ''
    });
  };

  const closeEditGigModal = () => setEditingGig(null);

  const handleGigFormChange = (e) => {
    const { name, value, type, checked } = e.target;
    setGigFormData(prev => ({ ...prev, [name]: type === 'checkbox' ? checked : value }));
  };

  const saveGigChanges = async () => {
    try {
      const token = localStorage.getItem('kre8_token');
      const res = await fetch(buildApiUrl(`/admin/gigs/${editingGig.id}`), {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          ...gigFormData,
          category: gigFormData.category?.trim() || undefined,
          price: gigFormData.price ? parseFloat(gigFormData.price) : undefined
        })
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        toast.error(json.message || 'Failed to update gig');
        return;
      }
      toast.success('Gig updated successfully');
      fetchDashboardData();
      closeEditGigModal();
    } catch {
      toast.error('Network error. Please try again.');
    }
  };

  const handleSignOut = () => {
    logout();
    navigate('/admin/login');
  };

  const handleNewsletterFormChange = (e) => {
    const { name, value } = e.target;
    setNewsletterForm(prev => ({ ...prev, [name]: value }));
  };

  const textToHtml = (text) => {
    if (!text) return '';
    const escaped = text.replace(/&/g, '&').replace(/</g, '<').replace(/>/g, '>');
    const paragraphs = escaped.split(/\n\n+/);
    return paragraphs.map(para => para.replace(/\n/g, '<br>')).map(para => `<p>${para}</p>`).join('');
  };

  const fetchNewsletterHistory = async () => {
    setLoadingHistory(true);
    try {
      const token = localStorage.getItem('kre8_token');
      const response = await fetch(buildApiUrl('/admin/newsletters'), {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await response.json();
      if (data.success) setNewsletterHistory(data.newsletters);
    } catch (error) {
      console.error('Error fetching newsletter history:', error);
    } finally {
      setLoadingHistory(false);
    }
  };

  const sendNewsletter = async () => {
    if (!newsletterForm.subject || !newsletterForm.html) {
      toast.error('Please fill in both subject and email content');
      return;
    }
    setSendingNewsletter(true);
    try {
      const token = localStorage.getItem('kre8_token');
      const htmlContent = textToHtml(newsletterForm.html);
      const response = await fetch(buildApiUrl('/admin/send-newsletter'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({
          subject: newsletterForm.subject,
          html: htmlContent,
          userType: newsletterForm.userType
        })
      });
      const data = await response.json();
      if (!response.ok || !data.success) {
        toast.error(data.message || 'Failed to send newsletter');
        return;
      }
      toast.success(`Newsletter sent successfully! ${data.success} emails sent, ${data.failed} failed`);
      setNewsletterForm({ subject: '', html: '', userType: 'all' });
      fetchNewsletterHistory();
    } catch (error) {
      toast.error('Network error. Please try again.');
    } finally {
      setSendingNewsletter(false);
    }
  };

  const filteredData = data.filter(item => {
    const search = searchQuery.toLowerCase();
    if (activeTab === 'applications') {
      return item.gig?.title?.toLowerCase().includes(search) || item.applicant?.fullName?.toLowerCase().includes(search);
    }
    if (activeTab === 'moderation') {
      return item.reason?.toLowerCase().includes(search) || item.reporter?.fullName?.toLowerCase().includes(search);
    }
    return true;
  });

  if (!isAuthenticated || !user || !hasAdminDashboardAccess(user)) return null;

  const renderOverview = () => (
    <>
      <header className="admin-header">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '12px' }}>
          <div>
            <h1>Overview</h1>
            <p>Platform health at a glance</p>
          </div>
          <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
            <MetricsPeriodFilter value={metricsPeriod} onChange={setMetricsPeriod} />
            <div style={{ position: 'relative' }}>
              <button
                onClick={() => setExportMenuOpen(exportMenuOpen === 'overview' ? null : 'overview')}
                disabled={exportingDb}
                style={{ backgroundColor: '#fff', color: '#1f2937', padding: '10px 16px', borderRadius: '8px', border: '1px solid #e5e7eb', cursor: exportingDb ? 'not-allowed' : 'pointer', opacity: exportingDb ? 0.7 : 1, fontWeight: '600', display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.9rem' }}
              >
                {exportingDb ? 'Exporting...' : 'Export Database'}
                <LuChevronDown size={14} style={{ opacity: 0.6 }} />
              </button>
              {exportMenuOpen === 'overview' && (
                <>
                  <div onClick={() => setExportMenuOpen(null)} style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, zIndex: 90 }} />
                  <div style={{ position: 'absolute', top: 'calc(100% + 6px)', right: 0, minWidth: '240px', backgroundColor: '#fff', borderRadius: '10px', border: '1px solid #e5e7eb', boxShadow: '0 10px 25px -10px rgba(0,0,0,0.15)', padding: '6px', zIndex: 100 }}>
                    {[
                      { key: 'both', label: 'JSON + SQL (ZIP)' },
                      { key: 'json', label: 'JSON' },
                      { key: 'sql', label: 'SQL' }
                    ].map((opt) => (
                      <button key={opt.key} onClick={() => triggerExport(opt.key)} disabled={exportingDb} style={{ display: 'block', width: '100%', padding: '10px 12px', border: 'none', background: 'transparent', textAlign: 'left', cursor: 'pointer' }}>
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      </header>
      <div className="stats-grid">
        <div className="stat-card"><div className="stat-icon-wrapper blue"><LuUsers /></div><span className="stat-value">{stats?.totalUsers || 0}</span><span className="stat-label">Total Users</span></div>
        <div className="stat-card"><div className="stat-icon-wrapper green"><LuBriefcase /></div><span className="stat-value">{stats?.activeGigs || 0}</span><span className="stat-label">Active Gigs</span></div>
        <div className="stat-card"><div className="stat-icon-wrapper purple"><LuFileText /></div><span className="stat-value">{stats?.applications || 0}</span><span className="stat-label">Applications</span></div>
        <div className="stat-card"><div className="stat-icon-wrapper orange"><LuFlag /></div><span className="stat-value">{stats?.newReports || 0}</span><span className="stat-label">New Reports</span></div>
      </div>
      <EngagementOverTime data={engagementData} period={metricsPeriod} />
      <GigCategories data={gigCategoriesData} />
      <GigEngagement topClickedGigs={gigEngagementData} />
      <ClickActivity dailyData={clickActivityData.dailyData} hourlyData={clickActivityData.hourlyData} />
    </>
  );

  const renderUsers = () => {
    const editableAccountTypes = isSuperAdmin(user) ? ACCOUNT_TYPES : ACCOUNT_TYPES.filter((t) => !['admin', 'super_admin'].includes(t));
    const editablePlatformRoles = isSuperAdmin(user) ? PLATFORM_ROLES : PLATFORM_ROLES.filter((r) => r !== 'admin');
    const canEditUserRoles = (targetUser) => isSuperAdmin(user) || !targetHasAdminAccess(targetUser);
    return (
      <>
        <header className="admin-header">
          <h1>Users</h1>
          <p>Manage platform members and permissions</p>
        </header>
        <div className="data-table-container">
          <div className="table-controls">
            <div className="search-bar">
              <LuSearch className="search-icon" />
              <input type="text" placeholder="Search by name or email..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} />
            </div>
            <div className="filter-options">
              <label className="admin-filter-label" htmlFor="user-type-filter">Filter by type</label>
              <select id="user-type-filter" className="table-select" value={userTypeFilter} onChange={(e) => setUserTypeFilter(e.target.value)}>
                <option value="all">All types</option>
                {ACCOUNT_TYPES.map((t) => (<option key={t} value={t}>{formatRoleLabel(t)}</option>))}
              </select>
            </div>
            <div className="filter-options">
              <label className="admin-filter-label" htmlFor="user-status-filter">Status</label>
              <select id="user-status-filter" className="table-select" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
                <option value="all">All</option>
                <option value="active">Active</option>
                <option value="suspended">Suspended</option>
                <option value="pending">Pending</option>
                <option value="inactive">Inactive</option>
              </select>
            </div>
          </div>
          <div className="desktop-only">
            <table className="admin-table admin-table-users">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Account type</th>
                  <th>Platform role</th>
                  <th>Status</th>
                  <th>Joined</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredData.map(u => (
                  <tr key={u.id}>
                    <td>
                      <div className="user-cell">
                        <div className="user-avatar-sm">{u.fullName?.charAt(0)}</div>
                        <span className="user-name-cell">{u.fullName}</span>
                      </div>
                    </td>
                    <td><a href={`mailto:${u.email}`}>{u.email}</a></td>
                    <td>
                      <select className="admin-role-select" value={u.userType || ''} disabled={updatingRolesUserId === u.id || loading || !canEditUserRoles(u)} aria-label={`Account type for ${u.fullName}`} onChange={(e) => { const next = e.target.value; if (!next) return; patchUserRoles(u.id, { userType: next }); }}>
                        <option value="" disabled>Not set</option>
                        {(isSuperAdmin(user) && targetHasAdminAccess(u) ? ACCOUNT_TYPES : editableAccountTypes).map((t) => (<option key={t} value={t}>{formatRoleLabel(t)}</option>))}
                      </select>
                    </td>
                    <td>
                      <select className="admin-role-select" value={PLATFORM_ROLES.includes(u.role) ? u.role : 'user'} disabled={updatingRolesUserId === u.id || loading || !canEditUserRoles(u)} aria-label={`Platform role for ${u.fullName}`} onChange={(e) => patchUserRoles(u.id, { role: e.target.value })}>
                        {(isSuperAdmin(user) && targetHasAdminAccess(u) ? PLATFORM_ROLES : editablePlatformRoles).map((r) => (<option key={r} value={r}>{formatRoleLabel(r)}</option>))}
                      </select>
                    </td>
                    <td><span className={`status-pill ${u.status || 'active'}`}>{u.status || 'active'}</span></td>
                    <td>{new Date(u.createdAt).toLocaleDateString()}</td>
                    <td className="actions-cell">
                      {u.status === 'suspended' ? (
                        <button className="icon-action-btn" title="Activate User" onClick={() => activateUser(u.id)} disabled={loading || updatingRolesUserId === u.id}><LuCircleCheck /></button>
                      ) : (
                        <button className="icon-action-btn" title="Suspend User" onClick={() => suspendUser(u.id)} disabled={loading || updatingRolesUserId === u.id}><LuShieldAlert /></button>
                      )}
                      <button className="icon-action-btn" title="Edit Profile" onClick={() => setEditingProfileUserId(u.id)}><LuPencil /></button>
                      <button className="icon-action-btn delete" title="Delete User" onClick={() => deleteUser(u.id)} disabled={loading || updatingRolesUserId === u.id}><LuTrash2 /></button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="mobile-only">
            <div className="users-cards">
              {filteredData.map(u => (
                <div key={u.id} className="user-card">
                  <div className="user-avatar">{u.fullName?.charAt(0) || '?'}</div>
                  <div className="user-info">
                    <span className="user-name">{u.fullName}</span>
                    <span className="user-email">{u.email}</span>
                  </div>
                  <div className="user-card-actions">
                    <button className="icon-action-btn" title="Edit Profile" onClick={() => setEditingProfileUserId(u.id)}><LuPencil /></button>
                    {u.status === 'suspended' ? (
                      <button className="icon-action-btn" title="Activate User" onClick={() => activateUser(u.id)}><LuCircleCheck /></button>
                    ) : (
                      <button className="icon-action-btn" title="Suspend User" onClick={() => suspendUser(u.id)}><LuShieldAlert /></button>
                    )}
                    <button className="icon-action-btn delete" title="Delete User" onClick={() => deleteUser(u.id)}><LuTrash2 /></button>
                  </div>
                </div>
              ))}
            </div>
          </div>
          {filteredData.length === 0 && !loading && (
            <div style={{ padding: '48px 16px', textAlign: 'center', color: '#6b7280' }}>
              <p style={{ fontSize: '1rem', margin: 0 }}>No users found matching the current filters.</p>
            </div>
          )}
          {usersPagination.totalPages > 1 && (
            <div className="admin-table-pagination">
              <button type="button" className="admin-pagination-btn" disabled={usersPage <= 1 || loading} onClick={() => setUsersPage((p) => Math.max(1, p - 1))}>Previous</button>
              <span className="admin-pagination-info">Page {usersPage} of {usersPagination.totalPages} ({usersPagination.totalCount} users)</span>
              <button type="button" className="admin-pagination-btn" disabled={usersPage >= usersPagination.totalPages || loading} onClick={() => setUsersPage((p) => p + 1)}>Next</button>
            </div>
          )}
        </div>
      </>
    );
  };

  const renderGigs = () => (
    <>
      <header className="admin-header">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <h1>Gigs</h1>
            <p>Review and moderate marketplace listings</p>
          </div>
          <button onClick={triggerImport} disabled={importingJobs} style={{ backgroundColor: '#1dbf73', color: 'white', padding: '10px 20px', borderRadius: '8px', border: 'none', cursor: importingJobs ? 'not-allowed' : 'pointer', fontWeight: '600' }}>
            {importingJobs ? 'Importing...' : 'Import Jobs from RSS'}
          </button>
        </div>
      </header>
      <div className="data-table-container">
        <div className="table-controls">
          <div className="search-bar">
            <LuSearch className="search-icon" />
            <input type="text" placeholder="Search by title or company..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} />
          </div>
          <div className="filter-options">
            <label className="admin-filter-label" htmlFor="gig-status-filter">Filter by status</label>
            <select id="gig-status-filter" className="table-select" value={gigStatusFilter} onChange={(e) => setGigStatusFilter(e.target.value)}>
              <option value="all">All statuses</option>
              <option value="pending">Pending</option>
              <option value="active">Active</option>
              <option value="paused">Paused</option>
              <option value="completed">Completed</option>
              <option value="flagged">Flagged</option>
            </select>
          </div>
        </div>
        <div className="admin-table-scroll">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Title</th><th>Company</th><th>Category</th><th>Budget</th><th>Source</th><th>Status</th><th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredData.map(gig => (
                <tr key={gig.id}>
                  <td className="gig-title-cell">{gig.title}</td>
                  <td>{gig.companyName || 'N/A'}</td>
                  <td>{gig.category}</td>
                  <td>₦{gig.price?.toLocaleString()}</td>
                  <td><span className={`type-badge ${gig.isImported ? 'admin' : 'user'}`}>{gig.source || 'KRE8'}</span></td>
                  <td><span className={`status-pill ${gig.status}`}>{gig.status}</span></td>
                  <td className="actions-cell">
                    {gig.status === 'pending' && (
                      <>
                        <button className="icon-action-btn" style={{ color: '#1dbf73' }} title="Approve Gig" onClick={() => updateGigStatus(gig.id, 'active')}><LuCircleCheck /></button>
                        <button className="icon-action-btn" style={{ color: '#e74c3c' }} title="Reject Gig" onClick={() => { const reason = window.prompt('Reason for rejection (optional):'); updateGigStatus(gig.id, 'flagged', reason); }}><LuCircleX /></button>
                      </>
                    )}
                    <button className="icon-action-btn" style={{ color: '#3498db' }} title="Edit Gig" onClick={() => openEditGigModal(gig)}><LuPencil /></button>
                    <button className="icon-action-btn delete" title="Delete Gig" onClick={() => deleteGigAsAdmin(gig.id)}><LuTrash2 /></button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {!debouncedSearchQuery && (
          <div className="admin-table-pagination">
            <button type="button" className="admin-pagination-btn" disabled={gigsPage <= 1 || loading} onClick={() => setGigsPage((p) => Math.max(1, p - 1))}>Previous</button>
            <span className="admin-pagination-info">Page {gigsPage} of {gigsPagination.totalPages}</span>
            <button type="button" className="admin-pagination-btn" disabled={gigsPage >= gigsPagination.totalPages || loading} onClick={() => setGigsPage((p) => p + 1)}>Next</button>
          </div>
        )}
      </div>
    </>
  );

  const renderApplications = () => (
    <>
      <header className="admin-header"><h1>Applications</h1><p>Monitor gig applications and project interest</p></header>
      <div className="data-table-container">
        <table className="admin-table">
          <thead>
            <tr><th>Gig Title</th><th>Applicant</th><th>Proposed Rate</th><th>Status</th><th>Applied On</th></tr>
          </thead>
          <tbody>
            {filteredData.map(app => (
              <tr key={app.id}>
                <td className="gig-title-cell">{app.gig?.title}</td>
                <td>{app.applicant?.fullName}</td>
                <td>₦{app.proposedRate?.toLocaleString()}</td>
                <td><span className={`status-pill ${app.status}`}>{app.status}</span></td>
                <td>{new Date(app.createdAt).toLocaleDateString()}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );

  const renderModeration = () => (
    <>
      <header className="admin-header"><h1>Moderation</h1><p>Review reports and platform flags</p></header>
      <div className="data-table-container">
        <table className="admin-table">
          <thead>
            <tr><th>Type</th><th>Reason</th><th>Reporter</th><th>Reported Item/User</th><th>Status</th><th>Date</th></tr>
          </thead>
          <tbody>
            {filteredData.map(report => (
              <tr key={report.id}>
                <td><span className="type-badge admin">{report.type}</span></td>
                <td className="report-reason-cell">{report.reason}</td>
                <td>{report.reporter?.fullName}</td>
                <td>{report.reportedUser?.fullName || 'N/A'}</td>
                <td><span className={`status-pill ${report.status}`}>{report.status}</span></td>
                <td>{new Date(report.createdAt).toLocaleDateString()}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );

  const renderNewsletter = () => (
    <>
      <header className="admin-header"><div><h1>Newsletter</h1><p>Send newsletters to subscribed users</p></div></header>
      <div style={{ backgroundColor: 'white', borderRadius: '12px', padding: '24px', marginBottom: '24px' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          <div>
            <label style={{ display: 'block', marginBottom: '8px', fontWeight: 600 }}>Subject *</label>
            <input type="text" name="subject" value={newsletterForm.subject} onChange={handleNewsletterFormChange} placeholder="Enter newsletter subject" style={{ width: '100%', padding: '12px', border: '1px solid #e5e7eb', borderRadius: '8px' }} />
          </div>
          <div>
            <label style={{ display: 'block', marginBottom: '8px', fontWeight: 600 }}>Target Audience</label>
            <select name="userType" value={newsletterForm.userType} onChange={handleNewsletterFormChange} style={{ width: '100%', padding: '12px', border: '1px solid #e5e7eb', borderRadius: '8px' }}>
              <option value="all">All Subscribed Users</option>
              <option value="freelancer">Freelancers Only</option>
              <option value="company">Companies Only</option>
              <option value="professional">Professionals Only</option>
              <option value="client">Clients Only</option>
              <option value="staff">Staff only (admin + super admin)</option>
            </select>
          </div>
          <div>
            <label style={{ display: 'block', marginBottom: '8px', fontWeight: 600 }}>Email Content *</label>
            <textarea name="html" value={newsletterForm.html} onChange={handleNewsletterFormChange} rows={12} style={{ width: '100%', padding: '12px', border: '1px solid #e5e7eb', borderRadius: '8px' }} />
          </div>
          <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end' }}>
            <button onClick={() => setNewsletterForm({ subject: '', html: '', userType: 'all' })} disabled={sendingNewsletter}>Clear</button>
            <button onClick={sendNewsletter} disabled={sendingNewsletter} style={{ padding: '12px 24px', borderRadius: '8px', border: 'none', backgroundColor: '#6366f1', color: 'white', fontWeight: 600 }}>
              {sendingNewsletter ? 'Sending...' : 'Send Newsletter'}
            </button>
          </div>
        </div>
      </div>
    </>
  );

  const editingUser = editingProfileUserId
    ? (activeTab === 'users' ? data : data.flatMap(r => [r.reporter, r.reportedUser].filter(Boolean))).find(u => u.id === editingProfileUserId)
    : null;

  return (
    <div className="admin-dashboard-layout">
      <nav className="admin-top-nav">
        <div className="admin-nav-brand" onClick={() => navigate('/')} style={{ cursor: 'pointer' }}>
          <div className="admin-brand-mark">
            <img src="/Logo.png" alt="" className="admin-brand-logo-img" />
          </div>
          <div className="admin-nav-brand-text">
            <span className="logo-text">KRE8</span>
            <span className="admin-badge">Admin</span>
          </div>
        </div>
        <div className="admin-nav-actions">
          <button className="admin-menu-trigger" onClick={() => setMenuOpen(!menuOpen)} aria-label="Toggle menu"><LuMenu /></button>
          {menuOpen && (
            <div className="admin-dropdown-menu">
              <button onClick={() => { setActiveTab('overview'); setMenuOpen(false); }} className={`dropdown-item ${activeTab === 'overview' ? 'active' : ''}`}><LuLayoutDashboard className="dropdown-icon" /><span>Overview</span></button>
              <button onClick={() => { setActiveTab('users'); setMenuOpen(false); }} className={`dropdown-item ${activeTab === 'users' ? 'active' : ''}`}><LuUsers className="dropdown-icon" /><span>Users</span></button>
              <button onClick={() => { setActiveTab('gigs'); setMenuOpen(false); }} className={`dropdown-item ${activeTab === 'gigs' ? 'active' : ''}`}><LuBriefcase className="dropdown-icon" /><span>Gigs</span></button>
              <button onClick={() => { setActiveTab('applications'); setMenuOpen(false); }} className={`dropdown-item ${activeTab === 'applications' ? 'active' : ''}`}><LuFileText className="dropdown-icon" /><span>Applications</span></button>
              <button onClick={() => { setActiveTab('moderation'); setMenuOpen(false); }} className={`dropdown-item ${activeTab === 'moderation' ? 'active' : ''}`}><LuFlag className="dropdown-icon" /><span>Moderation</span></button>
              <button onClick={() => { setActiveTab('newsletter'); setMenuOpen(false); }} className={`dropdown-item ${activeTab === 'newsletter' ? 'active' : ''}`}><LuMail className="dropdown-icon" /><span>Newsletter</span></button>
              <button onClick={() => { setActiveTab('drops-sales'); setMenuOpen(false); }} className={`dropdown-item ${activeTab === 'drops-sales' ? 'active' : ''}`}><LuPackage className="dropdown-icon" /><span>Drop sales</span></button>
              <div className="dropdown-divider" />
              <button onClick={handleSignOut} className="dropdown-item dropdown-signout"><LuLogOut className="dropdown-icon" /><span>Sign Out</span></button>
            </div>
          )}
        </div>
      </nav>
      <main className="admin-main-content">
        {loading ? <AdminDashboardSkeleton /> : (
          <>
            {activeTab === 'overview' && renderOverview()}
            {activeTab === 'users' && renderUsers()}
            {activeTab === 'gigs' && renderGigs()}
            {activeTab === 'applications' && renderApplications()}
            {activeTab === 'moderation' && renderModeration()}
            {activeTab === 'newsletter' && renderNewsletter()}
            {activeTab === 'drops-sales' && <AdminDropSales />}
          </>
        )}
      </main>
      {editingUser && (
        <EditProfileModal isOpen={!!editingUser} onClose={() => setEditingProfileUserId(null)} user={editingUser} onUpdateProfile={adminUpdateProfile} />
      )}
      {editingGig && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }} onClick={closeEditGigModal}>
          <div style={{ backgroundColor: 'white', borderRadius: '12px', padding: '24px', width: '90%', maxWidth: '700px', maxHeight: '90vh', overflowY: 'auto' }} onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
              <h2 style={{ margin: 0 }}>Edit Gig</h2>
              <button onClick={closeEditGigModal} style={{ background: 'none', border: 'none', cursor: 'pointer' }}><LuX /></button>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div><label>Title *</label><input type="text" name="title" value={gigFormData.title} onChange={handleGigFormChange} style={{ width: '100%', padding: '10px' }} /></div>
              <div><label>Description *</label><textarea name="description" value={gigFormData.description} onChange={handleGigFormChange} rows={4} style={{ width: '100%', padding: '10px' }} /></div>
              <div><label>Category *</label><input type="text" name="category" list="admin-gig-category-suggestions" value={gigFormData.category} onChange={handleGigFormChange} style={{ width: '100%', padding: '10px' }} /><datalist id="admin-gig-category-suggestions">{GIG_CATEGORY_SUGGESTIONS.map((category) => (<option key={category} value={category} />))}</datalist></div>
              <div><label>Price (₦)</label><input type="number" name="price" value={gigFormData.price} onChange={handleGigFormChange} style={{ width: '100%', padding: '10px' }} /></div>
              <div><label>Company Name</label><input type="text" name="companyName" value={gigFormData.companyName} onChange={handleGigFormChange} style={{ width: '100%', padding: '10px' }} /></div>
              <LocationDropdown name="location" label="Location (State)" value={gigFormData.location} onChange={handleGigFormChange} placeholder="Select state" includeNigeria={false} />
              <div><label>Status</label><select name="status" value={gigFormData.status} onChange={handleGigFormChange} style={{ width: '100%', padding: '10px' }}><option value="pending">Pending</option><option value="active">Active</option><option value="paused">Paused</option><option value="completed">Completed</option><option value="flagged">Flagged</option></select></div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px' }}>
                <button onClick={closeEditGigModal}>Cancel</button>
                <button onClick={saveGigChanges} style={{ backgroundColor: '#1dbf73', color: 'white', border: 'none', padding: '10px 24px', borderRadius: '8px' }}>Save Changes</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminDashboard;
