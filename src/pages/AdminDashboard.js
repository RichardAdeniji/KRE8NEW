import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import { useUser } from '../context/UserContext';
import { buildApiUrl } from '../utils/api';
import EditProfileModal from '../components/EditProfileModal';
import EngagementOverTime from '../components/admin/EngagementOverTime';
import GigCategories from '../components/admin/GigCategories';
import GigEngagement from '../components/admin/GigEngagement';
import ClickActivity from '../components/admin/ClickActivity';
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
  LuVideo,
  LuUpload,
  LuGripVertical,
  LuToggleLeft,
  LuToggleRight,
  LuPlus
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
  const [importingJobs, setImportingJobs] = useState(false);
  const [exportingDb, setExportingDb] = useState(false);
  const [exportFormat, setExportFormat] = useState('both');
  const [exportMenuOpen, setExportMenuOpen] = useState(null);
  const [updatingRolesUserId, setUpdatingRolesUserId] = useState(null);
  const [uploadingMusic, setUploadingMusic] = useState(false);
  const [editingMusicUserId, setEditingMusicUserId] = useState(null);
  const [musicUrlInput, setMusicUrlInput] = useState('');
  const [musicEnabledInput, setMusicEnabledInput] = useState(false);
  const [editingProfileUserId, setEditingProfileUserId] = useState(null);
  const [editingGig, setEditingGig] = useState(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [selectedUserId, setSelectedUserId] = useState(null);
  const [openDropdownUserId, setOpenDropdownUserId] = useState(null);
  const [gigFormData, setGigFormData] = useState({
    title: '',
    description: '',
    category: '',
    price: '',
    skills: '',
    priceRange: '',
    negotiable: false,
    location: '',
    workArrangement: '',
    companyName: '',
    modeOfApplication: '',
    adminNotes: '',
    status: ''
  });

  // Newsletter form state
  const [newsletterForm, setNewsletterForm] = useState({
    subject: '',
    html: '',
    userType: 'all'
  });
  const [sendingNewsletter, setSendingNewsletter] = useState(false);
  const [newsletterHistory, setNewsletterHistory] = useState([]);
  const [loadingHistory, setLoadingHistory] = useState(false);

  // Hero videos state
  const [heroVideos, setHeroVideos] = useState([]);
  const [loadingVideos, setLoadingVideos] = useState(false);
  const [uploadingVideo, setUploadingVideo] = useState(false);
  const [draggedVideoId, setDraggedVideoId] = useState(null);

  // Analytics data states
  const [engagementData, setEngagementData] = useState([]);
  const [gigCategoriesData, setGigCategoriesData] = useState([]);
  const [gigEngagementData, setGigEngagementData] = useState([]);
  const [clickActivityData, setClickActivityData] = useState({ dailyData: [], hourlyData: [] });

  // Debounce search query
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearchQuery(searchQuery);
    }, 300); // 300ms debounce

    return () => {
      clearTimeout(timer);
    };
  }, [searchQuery]);

  useEffect(() => {
    if (!isAuthenticated || !user || !hasAdminDashboardAccess(user)) {
      navigate('/admin/login');
      return;
    }
    fetchDashboardData();
    // Fetch newsletter history when newsletter tab is active
    if (activeTab === 'newsletter') {
      fetchNewsletterHistory();
    }
    // Fetch hero videos when hero videos tab is active
    if (activeTab === 'heroVideos') {
      fetchHeroVideos();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAuthenticated, user, navigate, activeTab, userTypeFilter, gigStatusFilter, gigsPage, debouncedSearchQuery]);

  useEffect(() => {
    setSearchQuery('');
  }, [activeTab]);

  useEffect(() => {
    setGigsPage(1);
  }, [gigStatusFilter, debouncedSearchQuery]);

  const fetchDashboardData = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem('kre8_token');
      
      // Always fetch stats for overview or general context
      const statsRes = await fetch(buildApiUrl('/admin/stats'), {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const statsData = await statsRes.json();
      if (statsData.success) setStats(statsData.stats);

      // Fetch analytics data for overview tab
      if (activeTab === 'overview') {
        const [engagementRes, categoriesRes, engagementGigsRes, clickRes] = await Promise.all([
          fetch(buildApiUrl('/admin/engagement-over-time'), {
            headers: { 'Authorization': `Bearer ${token}` }
          }),
          fetch(buildApiUrl('/admin/gig-categories'), {
            headers: { 'Authorization': `Bearer ${token}` }
          }),
          fetch(buildApiUrl('/admin/gig-engagement'), {
            headers: { 'Authorization': `Bearer ${token}` }
          }),
          fetch(buildApiUrl('/admin/click-activity'), {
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

      // Fetch specific tab data
      if (activeTab === 'users') {
        const usersParams = new URLSearchParams();
        if (userTypeFilter !== 'all') {
          usersParams.set('role', userTypeFilter);
        }
        if (debouncedSearchQuery) {
          usersParams.set('search', debouncedSearchQuery);
        }
        const usersQs = usersParams.toString() ? `?${usersParams.toString()}` : '';
        const res = await fetch(buildApiUrl(`/admin/users${usersQs}`), {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        const json = await res.json();
        if (json.success) setData(json.users);
      } else if (activeTab === 'gigs') {
        const gigsParams = new URLSearchParams();
        // When searching, show all results without pagination
        if (!debouncedSearchQuery) {
          gigsParams.set('page', gigsPage.toString());
          gigsParams.set('limit', GIGS_PAGE_SIZE.toString());
        }
        if (gigStatusFilter !== 'all') {
          gigsParams.set('status', gigStatusFilter);
        }
        if (debouncedSearchQuery) {
          gigsParams.set('search', debouncedSearchQuery);
        }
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
      // Add other tabs as backend endpoints are ready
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
      setData((prev) =>
        prev.map((row) =>
          row.id === targetUserId ? { ...row, ...json.user } : row
        )
      );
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
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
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
        headers: {
          Authorization: `Bearer ${token}`
        }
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

  const handleFileUpload = async (e, targetUserId) => {
    const file = e.target.files[0];
    if (!file) return;

    setUploadingMusic(true);
    try {
      const token = localStorage.getItem('kre8_token');
      const formData = new FormData();
      formData.append('musicFile', file);

      const res = await fetch(buildApiUrl(`/admin/users/${targetUserId}/profile-music/upload`), {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`
        },
        body: formData
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        toast.error(json.message || 'Failed to upload profile music');
        return;
      }
      toast.success(json.message || 'Profile music uploaded');
      fetchDashboardData();
      setEditingMusicUserId(null);
    } catch {
      toast.error('Network error. Please try again.');
    } finally {
      setUploadingMusic(false);
    }
  };

  const adminUpdateProfile = async (formData) => {
    try {
      const token = localStorage.getItem('kre8_token');
      const res = await fetch(buildApiUrl(`/admin/users/${editingProfileUserId}/profile`), {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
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

  const updateProfileMusic = async (targetUserId) => {
    try {
      const token = localStorage.getItem('kre8_token');
      const res = await fetch(buildApiUrl(`/admin/users/${targetUserId}/profile-music`), {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          profileMusicUrl: musicUrlInput,
          profileMusicEnabled: musicEnabledInput
        })
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        toast.error(json.message || 'Failed to update profile music');
        return;
      }
      toast.success(json.message || 'Profile music updated');
      fetchDashboardData();
      setEditingMusicUserId(null);
    } catch {
      toast.error('Network error. Please try again.');
    }
  };

  const deleteGigAsAdmin = async (gigId) => {
    const ok = window.confirm('Delete this gig permanently? This cannot be undone.');
    if (!ok) return;

    try {
      const token = localStorage.getItem('kre8_token');
      const res = await fetch(buildApiUrl(`/admin/gigs/${gigId}`), {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${token}`
        }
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
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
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
        headers: {
          Authorization: `Bearer ${token}`
        }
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

      const res = await fetch(url, {
        headers: {
          Authorization: `Bearer ${token}`
        }
      });

      if (!res.ok) {
        let errMsg = 'Export failed';
        try {
          const json = await res.json();
          errMsg = json?.message || errMsg;
        } catch (_) { /* ignore non-JSON error */ }
        toast.error(errMsg);
        return;
      }

      const disposition = res.headers.get('Content-Disposition') || '';
      const match = disposition.match(/filename="?([^"]+)"?/);
      const blob = await res.blob();
      const objectUrl = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = objectUrl;

      // Use filename from header if available, otherwise generate appropriate filename based on format
      if (match?.[1]) {
        a.download = match[1];
      } else {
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
      negotiable: gig.negotiable || false,
      location: gig.location || '',
      workArrangement: gig.workArrangement || '',
      companyName: gig.companyName || '',
      modeOfApplication: gig.modeOfApplication || '',
      adminNotes: gig.adminNotes || '',
      status: gig.status || ''
    });
  };

  const closeEditGigModal = () => {
    setEditingGig(null);
  };

  const handleGigFormChange = (e) => {
    const { name, value, type, checked } = e.target;
    setGigFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
  };

  const saveGigChanges = async () => {
    try {
      const token = localStorage.getItem('kre8_token');
      const res = await fetch(buildApiUrl(`/admin/gigs/${editingGig.id}`), {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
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
    setNewsletterForm(prev => ({
      ...prev,
      [name]: value
    }));
  };

  // Convert plain text to HTML with preserved formatting
  const textToHtml = (text) => {
    if (!text) return '';
    // Escape HTML characters
    const escaped = text
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
    // Convert line breaks to <br> and double line breaks to paragraphs
    const paragraphs = escaped.split(/\n\n+/);
    return paragraphs
      .map(para => para.replace(/\n/g, '<br>'))
      .map(para => `<p>${para}</p>`)
      .join('');
  };

  const fetchNewsletterHistory = async () => {
    setLoadingHistory(true);
    try {
      const token = localStorage.getItem('kre8_token');
      const response = await fetch(buildApiUrl('/admin/newsletters'), {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      const data = await response.json();

      if (data.success) {
        setNewsletterHistory(data.newsletters);
      }
    } catch (error) {
      console.error('Error fetching newsletter history:', error);
    } finally {
      setLoadingHistory(false);
    }
  };

  const fetchHeroVideos = async () => {
    setLoadingVideos(true);
    try {
      const token = localStorage.getItem('kre8_token');
      const response = await fetch(buildApiUrl('/admin/homepage-videos'), {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      const data = await response.json();

      if (data.success) {
        setHeroVideos(data.videos);
      }
    } catch (error) {
      console.error('Error fetching hero videos:', error);
    } finally {
      setLoadingVideos(false);
    }
  };

  const handleVideoUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    // Max 4 uploaded videos (default video is always present)
    if (heroVideos.length >= 4) {
      toast.error('Maximum of 4 uploaded videos allowed. Delete or deactivate a video first.');
      return;
    }

    setUploadingVideo(true);
    try {
      const token = localStorage.getItem('kre8_token');
      const formData = new FormData();
      formData.append('video', file);

      const response = await fetch(buildApiUrl('/admin/homepage-videos'), {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`
        },
        body: formData
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        toast.error(data.message || 'Failed to upload video');
        return;
      }

      toast.success('Video uploaded successfully');
      fetchHeroVideos();
    } catch (error) {
      toast.error('Network error. Please try again.');
    } finally {
      setUploadingVideo(false);
      e.target.value = '';
    }
  };

  const handleToggleVideo = async (id) => {
    try {
      const token = localStorage.getItem('kre8_token');
      const response = await fetch(buildApiUrl(`/admin/homepage-videos/${id}/toggle`), {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        toast.error(data.message || 'Failed to toggle video');
        return;
      }

      toast.success(data.message);
      fetchHeroVideos();
    } catch (error) {
      toast.error('Network error. Please try again.');
    }
  };

  const handleDeleteVideo = async (id) => {
    if (!window.confirm('Are you sure you want to delete this video?')) {
      return;
    }

    try {
      const token = localStorage.getItem('kre8_token');
      const response = await fetch(buildApiUrl(`/admin/homepage-videos/${id}`), {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        toast.error(data.message || 'Failed to delete video');
        return;
      }

      toast.success('Video deleted successfully');
      fetchHeroVideos();
    } catch (error) {
      toast.error('Network error. Please try again.');
    }
  };

  const handleVideoReorder = async (newOrder) => {
    try {
      const token = localStorage.getItem('kre8_token');
      const response = await fetch(buildApiUrl('/admin/homepage-videos/reorder'), {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ videoIds: newOrder })
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        toast.error(data.message || 'Failed to reorder videos');
        return;
      }

      fetchHeroVideos();
    } catch (error) {
      toast.error('Network error. Please try again.');
    }
  };

  const handleDragStart = (e, id) => {
    setDraggedVideoId(id);
  };

  const handleDragOver = (e) => {
    e.preventDefault();
  };

  const handleDrop = (e, targetId) => {
    e.preventDefault();
    if (draggedVideoId === targetId) return;

    const newOrder = [...heroVideos];
    const draggedIndex = newOrder.findIndex(v => v.id === draggedVideoId);
    const targetIndex = newOrder.findIndex(v => v.id === targetId);

    const [draggedVideo] = newOrder.splice(draggedIndex, 1);
    newOrder.splice(targetIndex, 0, draggedVideo);

    handleVideoReorder(newOrder.map(v => v.id));
    setDraggedVideoId(null);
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
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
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
      setNewsletterForm({
        subject: '',
        html: '',
        userType: 'all'
      });
      // Refresh history after sending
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
          <div style={{ position: 'relative' }}>
            <button
              onClick={() => setExportMenuOpen(exportMenuOpen === 'overview' ? null : 'overview')}
              disabled={exportingDb}
              style={{
                backgroundColor: '#fff',
                color: '#1f2937',
                padding: '10px 16px',
                borderRadius: '8px',
                border: '1px solid #e5e7eb',
                cursor: exportingDb ? 'not-allowed' : 'pointer',
                opacity: exportingDb ? 0.7 : 1,
                fontWeight: '600',
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                fontSize: '0.9rem',
                boxShadow: '0 1px 2px rgba(0,0,0,0.04)',
                transition: 'all 0.15s ease',
              }}
              onMouseEnter={(e) => { if (!exportingDb) e.currentTarget.style.backgroundColor = '#f9fafb'; }}
              onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = '#fff'; }}
            >
              {exportingDb ? (
                <div style={{
                  width: '15px',
                  height: '15px',
                  border: '2px solid rgba(0,0,0,0.15)',
                  borderTopColor: '#1dbf73',
                  borderRadius: '50%',
                  animation: 'spin 0.8s linear infinite',
                }} />
              ) : (
                <LuDatabase size={16} style={{ color: '#6366f1' }} />
              )}
              {exportingDb ? 'Exporting...' : 'Export Database'}
              <LuChevronDown size={14} style={{ opacity: 0.6 }} />
            </button>

            {exportMenuOpen === 'overview' && (
              <>
                <div
                  onClick={() => setExportMenuOpen(null)}
                  style={{
                    position: 'fixed',
                    top: 0, left: 0, right: 0, bottom: 0,
                    zIndex: 90,
                  }}
                />
                <div style={{
                  position: 'absolute',
                  top: 'calc(100% + 6px)',
                  right: 0,
                  minWidth: '240px',
                  backgroundColor: '#fff',
                  borderRadius: '10px',
                  border: '1px solid #e5e7eb',
                  boxShadow: '0 10px 25px -10px rgba(0,0,0,0.15), 0 4px 10px -4px rgba(0,0,0,0.08)',
                  padding: '6px',
                  zIndex: 100,
                }}>
                  <div style={{
                    padding: '8px 12px',
                    fontSize: '0.75rem',
                    fontWeight: 600,
                    color: '#6b7280',
                    textTransform: 'uppercase',
                    letterSpacing: '0.03em',
                  }}>
                    Choose Format
                  </div>
                  {[
                    { key: 'both', label: 'JSON + SQL (ZIP)', desc: 'Recommended — Full backup', icon: LuDownload, color: '#1dbf73' },
                    { key: 'json', label: 'JSON', desc: 'All tables with relations', icon: LuFileText, color: '#6366f1' },
                    { key: 'sql', label: 'SQL', desc: 'INSERT statements', icon: LuDatabase, color: '#f59e0b' },
                  ].map((opt) => {
                    const Icon = opt.icon;
                    return (
                      <button
                        key={opt.key}
                        onClick={() => triggerExport(opt.key)}
                        disabled={exportingDb}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '10px',
                          width: '100%',
                          padding: '10px 12px',
                          borderRadius: '7px',
                          border: 'none',
                          backgroundColor: 'transparent',
                          cursor: exportingDb ? 'not-allowed' : 'pointer',
                          textAlign: 'left',
                          color: '#111827',
                          fontSize: '0.9rem',
                          fontWeight: 500,
                          opacity: exportingDb ? 0.5 : 1,
                          transition: 'background-color 0.1s ease',
                        }}
                        onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = '#f3f4f6'; }}
                        onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = 'transparent'; }}
                      >
                        <div style={{
                          width: '32px',
                          height: '32px',
                          borderRadius: '8px',
                          backgroundColor: `${opt.color}15`,
                          color: opt.color,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          flexShrink: 0,
                        }}>
                          <Icon size={15} />
                        </div>
                        <div style={{ display: 'flex', flexDirection: 'column' }}>
                          <span style={{ fontWeight: 600, lineHeight: 1.2 }}>{opt.label}</span>
                          <span style={{ fontSize: '0.75rem', color: '#6b7280', fontWeight: 400 }}>{opt.desc}</span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Stat Cards */}
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-icon-wrapper blue">
            <LuUsers />
          </div>
          <span className="stat-value">{stats?.totalUsers || 0}</span>
          <span className="stat-label">Total Users</span>
          <span className="stat-change positive">+{stats?.weeklyGrowth || 0} this week</span>
        </div>

        <div className="stat-card">
          <div className="stat-icon-wrapper green">
            <LuBriefcase />
          </div>
          <span className="stat-value">{stats?.activeGigs || 0}</span>
          <span className="stat-label">Active Gigs</span>
          <span className="stat-change">{stats?.completedGigs || 0} completed</span>
        </div>

        <div className="stat-card">
          <div className="stat-icon-wrapper purple">
            <LuFileText />
          </div>
          <span className="stat-value">{stats?.applications || 0}</span>
          <span className="stat-label">Applications</span>
          <span className="stat-change">{stats?.applicationsPending || 0} pending</span>
        </div>

        <div className="stat-card">
          <div className="stat-icon-wrapper orange">
            <LuFlag />
          </div>
          <span className="stat-value">{stats?.newReports || 0}</span>
          <span className="stat-label">New Reports</span>
          <span className="stat-change">Last 24 hours</span>
        </div>

        <div className="stat-card">
          <div className="stat-icon-wrapper blue">
            <LuUsers />
          </div>
          <span className="stat-value">{stats?.freelancers || 0}</span>
          <span className="stat-label">Freelancers</span>
          <span className="stat-change">{stats?.companies || 0} companies</span>
        </div>

        <div className="stat-card">
          <div className="stat-icon-wrapper green">
            <LuBriefcase />
          </div>
          <span className="stat-value">{stats?.totalGigs || 0}</span>
          <span className="stat-label">Total Gigs</span>
          <span className="stat-change">All time</span>
        </div>

        <div className="stat-card">
          <div className="stat-icon-wrapper purple">
            <LuCircleCheck />
          </div>
          <span className="stat-value">{stats?.applicationsAccepted || 0}</span>
          <span className="stat-label">Accepted</span>
          <span className="stat-change">{stats?.applicationsRejected || 0} rejected</span>
        </div>

        <div className="stat-card">
          <div className="stat-icon-wrapper orange">
            <LuShieldAlert />
          </div>
          <span className="stat-value">{stats?.pendingVerifications || 0}</span>
          <span className="stat-label">Pending Review</span>
          <span className="stat-change">Needs attention</span>
        </div>
      </div>

      {/* Engagement Over Time Chart */}
      <EngagementOverTime data={engagementData} />

      {/* Detail Sections */}
      <div className="details-grid">
        <div className="detail-section">
          <h3>User Breakdown</h3>
          <div className="breakdown-list">
            <div className="breakdown-item">
              <div className="breakdown-info">
                <span className="breakdown-label">Freelancers</span>
                <span className="breakdown-value">{stats?.freelancers ?? stats?.creators ?? 0}</span>
              </div>
              <div className="progress-bar-bg">
                <div 
                  className="progress-bar-fill progress-bar-fill--accent" 
                  style={{ width: `${stats?.totalUsers > 0 ? ((stats?.freelancers ?? stats?.creators ?? 0) / stats.totalUsers) * 100 : 0}%` }}
                ></div>
              </div>
            </div>
            <div className="breakdown-item">
              <div className="breakdown-info">
                <span className="breakdown-label">Companies</span>
                <span className="breakdown-value">{stats?.clients || 0}</span>
              </div>
              <div className="progress-bar-bg">
                <div 
                  className="progress-bar-fill progress-bar-fill--accent" 
                  style={{ width: `${stats?.totalUsers > 0 ? (stats.clients / stats.totalUsers) * 100 : 0}%` }}
                ></div>
              </div>
            </div>
          </div>
        </div>

        <div className="detail-section">
          <h3>Application Status</h3>
          <div className="status-icons-row">
            <div className="status-icon-item">
              <div className="status-icon-circle pending">
                <LuClock />
              </div>
              <span className="status-value">{stats?.applicationsPending ?? 0}</span>
              <span className="status-label">Pending</span>
            </div>
            <div className="status-icon-item">
              <div className="status-icon-circle accepted">
                <LuCircleCheck />
              </div>
              <span className="status-value">{stats?.applicationsAccepted ?? 0}</span>
              <span className="status-label">Accepted</span>
            </div>
            <div className="status-icon-item">
              <div className="status-icon-circle rejected">
                <LuCircleX />
              </div>
              <span className="status-value">{stats?.applicationsRejected ?? 0}</span>
              <span className="status-label">Rejected</span>
            </div>
          </div>
        </div>
      </div>

      {/* Gig Categories Chart */}
      <GigCategories data={gigCategoriesData} />

      {/* Gig Engagement (including Click Activity) */}
      <GigEngagement topClickedGigs={gigEngagementData} />
      <ClickActivity dailyData={clickActivityData.dailyData} hourlyData={clickActivityData.hourlyData} />
    </>
  );

  const renderUsers = () => {
    const editableAccountTypes = isSuperAdmin(user)
      ? ACCOUNT_TYPES
      : ACCOUNT_TYPES.filter((t) => !['admin', 'super_admin'].includes(t));
    const editablePlatformRoles = isSuperAdmin(user)
      ? PLATFORM_ROLES
      : PLATFORM_ROLES.filter((r) => r !== 'admin');
    const canEditUserRoles = (targetUser) =>
      isSuperAdmin(user) || !targetHasAdminAccess(targetUser);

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
            <input
              type="text"
              placeholder="Search by name or email..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
          <div className="filter-options">
            <label className="admin-filter-label" htmlFor="user-type-filter">
              Filter by type
            </label>
            <select
              id="user-type-filter"
              className="table-select"
              value={userTypeFilter}
              onChange={(e) => setUserTypeFilter(e.target.value)}
            >
              <option value="all">All types</option>
              {ACCOUNT_TYPES.map((t) => (
                <option key={t} value={t}>
                  {formatRoleLabel(t)}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Desktop: Table View */}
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
                <th>Profile Music</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredData.map(u => (
                <React.Fragment key={u.id}>
                  <tr>
                    <td>
                      <div className="user-cell">
                        <div className="user-avatar-sm">{u.fullName?.charAt(0)}</div>
                        <span className="user-name-cell">{u.fullName}</span>
                      </div>
                    </td>
                    <td><a href={`mailto:${u.email}`}>{u.email}</a></td>
                    <td>
                      <select
                        className="admin-role-select"
                        value={u.userType || ''}
                        disabled={updatingRolesUserId === u.id || loading || !canEditUserRoles(u)}
                        aria-label={`Account type for ${u.fullName}`}
                        onChange={(e) => {
                          const next = e.target.value;
                          if (!next) return;
                          patchUserRoles(u.id, { userType: next });
                        }}
                      >
                        <option value="" disabled>
                          Not set
                        </option>
                        {(isSuperAdmin(user) && targetHasAdminAccess(u)
                          ? ACCOUNT_TYPES
                          : editableAccountTypes
                        ).map((t) => (
                          <option key={t} value={t}>
                            {formatRoleLabel(t)}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td>
                      <select
                        className="admin-role-select"
                        value={PLATFORM_ROLES.includes(u.role) ? u.role : 'user'}
                        disabled={updatingRolesUserId === u.id || loading || !canEditUserRoles(u)}
                        aria-label={`Platform role for ${u.fullName}`}
                        onChange={(e) => patchUserRoles(u.id, { role: e.target.value })}
                      >
                        {(isSuperAdmin(user) && targetHasAdminAccess(u)
                          ? PLATFORM_ROLES
                          : editablePlatformRoles
                        ).map((r) => (
                          <option key={r} value={r}>
                            {formatRoleLabel(r)}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td>
                      <span className={`status-pill ${u.status || 'active'}`}>
                        {u.status || 'active'}
                      </span>
                    </td>
                    <td>{new Date(u.createdAt).toLocaleDateString()}</td>
                    <td>
                      {u.profileMusicEnabled ? (
                        <span style={{ color: '#1dbf73', fontWeight: 600 }}>
                          Enabled
                        </span>
                      ) : (
                        <span style={{ color: '#999' }}>Disabled</span>
                      )}
                    </td>
                    <td className="actions-cell">
                      {u.status === 'suspended' ? (
                        <button
                          className="icon-action-btn"
                          title="Activate User"
                          onClick={() => activateUser(u.id)}
                          disabled={loading || updatingRolesUserId === u.id}
                        >
                          <LuCircleCheck />
                        </button>
                      ) : (
                        <button
                          className="icon-action-btn"
                          title="Suspend User"
                          onClick={() => suspendUser(u.id)}
                          disabled={loading || updatingRolesUserId === u.id}
                        >
                          <LuShieldAlert />
                        </button>
                      )}
                      <button
                        className="icon-action-btn"
                        title="Edit Profile"
                        onClick={() => {
                          setEditingProfileUserId(u.id);
                        }}
                      >
                        <LuPencil />
                      </button>
                      <button
                        className="icon-action-btn"
                        title="Edit Profile Music"
                        onClick={() => {
                          setEditingMusicUserId(u.id);
                          setMusicUrlInput(u.profileMusicUrl || '');
                          setMusicEnabledInput(u.profileMusicEnabled || false);
                        }}
                      >
                        <LuFileText />
                      </button>
                      <button className="icon-action-btn delete" title="Delete User" disabled>
                        <LuTrash2 />
                      </button>
                    </td>
                  </tr>
                  {editingMusicUserId === u.id && (
                    <tr>
                      <td colSpan={8} style={{ padding: '1rem 2rem', backgroundColor: '#f8fffa' }}>
                        <div style={{ maxWidth: '600px' }}>
                          <h4 style={{ marginBottom: '1rem' }}>Profile Music Settings for {u.fullName}</h4>

                          {/* File Upload Option */}
                          <div style={{ marginBottom: '1.5rem' }}>
                            <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 600 }}>
                              Upload Music File (MP3, WAV, OGG, FLAC, AAC - Max 10MB)
                            </label>
                            <input
                              type="file"
                              accept="audio/*"
                              onChange={(e) => handleFileUpload(e, u.id)}
                              disabled={uploadingMusic}
                              style={{
                                width: '100%',
                                padding: '0.75rem',
                                border: '1px solid #ddd',
                                borderRadius: '8px',
                                fontSize: '0.95rem'
                              }}
                            />
                            {uploadingMusic && (
                              <div style={{ marginTop: '0.5rem', color: '#666' }}>
                                Uploading...
                              </div>
                            )}
                          </div>

                          <div style={{ textAlign: 'center', margin: '1rem 0', color: '#999' }}>
                            — OR —
                          </div>

                          {/* URL Option */}
                          <div style={{ marginBottom: '1rem' }}>
                            <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 600 }}>
                              Music URL (MP3, WAV, etc.)
                            </label>
                            <input
                              type="url"
                              value={musicUrlInput}
                              onChange={(e) => setMusicUrlInput(e.target.value)}
                              placeholder="https://example.com/music.mp3"
                              style={{
                                width: '100%',
                                padding: '0.75rem',
                                border: '1px solid #ddd',
                                borderRadius: '8px',
                                fontSize: '0.95rem',
                                boxSizing: 'border-box'
                              }}
                            />
                          </div>
                          <div style={{ marginBottom: '1.25rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                            <input
                              type="checkbox"
                              id={`music-enabled-${u.id}`}
                              checked={musicEnabledInput}
                              onChange={(e) => setMusicEnabledInput(e.target.checked)}
                            />
                            <label htmlFor={`music-enabled-${u.id}`} style={{ fontWeight: 500 }}>
                              Enable profile music
                            </label>
                          </div>
                          <div style={{ display: 'flex', gap: '1rem' }}>
                            <button
                              onClick={() => updateProfileMusic(u.id)}
                              style={{
                                backgroundColor: '#1dbf73',
                                color: '#fff',
                                padding: '0.75rem 1.5rem',
                                border: 'none',
                                borderRadius: '8px',
                                fontWeight: 600,
                                cursor: 'pointer'
                              }}
                            >
                              Save Changes
                            </button>
                            <button
                              onClick={() => setEditingMusicUserId(null)}
                              style={{
                                backgroundColor: '#fff',
                                color: '#666',
                                padding: '0.75rem 1.5rem',
                                border: '1px solid #ddd',
                                borderRadius: '8px',
                                fontWeight: 600,
                                cursor: 'pointer'
                              }}
                            >
                              Cancel
                            </button>
                          </div>
                        </div>
                      </td>
                    </tr>
                  )}
                </React.Fragment>
              ))}
            </tbody>
          </table>
        </div>

        {/* Mobile: Card View with Dropdown */}
        <div className="mobile-only">
          <div style={{ marginBottom: '1rem' }}>
            <p style={{ fontSize: '0.9rem', color: '#6c757d' }}>{filteredData.length} total user{filteredData.length !== 1 ? 's' : ''}</p>
          </div>
          <div className="users-cards">
            {filteredData.map(u => (
              <div
                key={u.id}
                className="user-card"
                onDoubleClick={(e) => {
                  e.stopPropagation();
                  setOpenDropdownUserId(openDropdownUserId === u.id ? null : u.id);
                }}
              >
                <div className="user-avatar">
                  {u.fullName?.charAt(0) || '?'}
                </div>
                <div className="user-info">
                  <span className="user-name">{u.fullName}</span>
                  <span className="user-email">{u.email}</span>
                </div>

                {/* Dropdown Menu */}
                {openDropdownUserId === u.id && (
                  <>
                    {/* Dropdown Overlay to close when clicking outside */}
                    <div
                      style={{
                        position: 'fixed',
                        top: 0,
                        left: 0,
                        right: 0,
                        bottom: 0,
                        zIndex: 40
                      }}
                      onClick={() => setOpenDropdownUserId(null)}
                    />
                    <div className="user-dropdown-menu">
                      {/* Edit Profile */}
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setEditingProfileUserId(u.id);
                          setOpenDropdownUserId(null);
                        }}
                      >
                        <LuPencil /> Edit Profile
                      </button>

                      {/* Edit Profile Music */}
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setEditingMusicUserId(u.id);
                          setMusicUrlInput(u.profileMusicUrl || '');
                          setMusicEnabledInput(u.profileMusicEnabled || false);
                          setOpenDropdownUserId(null);
                        }}
                      >
                        <LuFileText /> Edit Music
                      </button>

                      <div style={{ height: '1px', backgroundColor: '#e9ecef', margin: '0.25rem 0' }} />

                      {/* Activate/Suspend */}
                      {u.status === 'suspended' ? (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            activateUser(u.id);
                            setOpenDropdownUserId(null);
                          }}
                          disabled={loading || updatingRolesUserId === u.id}
                          style={{ color: '#10b981' }}
                        >
                          <LuCircleCheck /> Activate User
                        </button>
                      ) : (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            suspendUser(u.id);
                            setOpenDropdownUserId(null);
                          }}
                          disabled={loading || updatingRolesUserId === u.id}
                          style={{ color: '#f59e0b' }}
                        >
                          <LuShieldAlert /> Suspend User
                        </button>
                      )}

                      {/* Delete User */}
                      <button disabled>
                        <LuTrash2 /> Delete User
                      </button>
                    </div>
                  </>
                )}
              </div>
            ))}
          </div>

          {/* Mobile Editing Music Modal */}
          {editingMusicUserId && (
            <div style={{
              backgroundColor: '#f8fffa',
              border: '1px solid #d1fae5',
              borderRadius: '12px',
              padding: '1.5rem',
              marginTop: '1rem'
            }}>
              <div style={{ maxWidth: '500px', margin: '0 auto' }}>
                <h4 style={{ marginBottom: '1rem', color: '#1a1a1a' }}>Profile Music Settings</h4>

                {/* File Upload Option */}
                <div style={{ marginBottom: '1.5rem' }}>
                  <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 600, color: '#495057' }}>
                    Upload Music File (MP3, WAV, OGG, FLAC, AAC - Max 10MB)
                  </label>
                  <input
                    type="file"
                    accept="audio/*"
                    onChange={(e) => handleFileUpload(e, editingMusicUserId)}
                    disabled={uploadingMusic}
                    style={{
                      width: '100%',
                      padding: '0.75rem',
                      border: '1px solid #ddd',
                      borderRadius: '8px',
                      fontSize: '0.95rem',
                      backgroundColor: '#fff',
                      boxSizing: 'border-box'
                    }}
                  />
                  {uploadingMusic && (
                    <div style={{ marginTop: '0.5rem', color: '#666' }}>
                      Uploading...
                    </div>
                  )}
                </div>

                <div style={{ textAlign: 'center', margin: '1rem 0', color: '#999' }}>
                  — OR —
                </div>

                {/* URL Option */}
                <div style={{ marginBottom: '1rem' }}>
                  <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 600, color: '#495057' }}>
                    Music URL (MP3, WAV, etc.)
                  </label>
                  <input
                    type="url"
                    value={musicUrlInput}
                    onChange={(e) => setMusicUrlInput(e.target.value)}
                    placeholder="https://example.com/music.mp3"
                    style={{
                      width: '100%',
                      padding: '0.75rem',
                      border: '1px solid #ddd',
                      borderRadius: '8px',
                      fontSize: '0.95rem',
                      backgroundColor: '#fff',
                      boxSizing: 'border-box'
                    }}
                  />
                </div>

                <div style={{ marginBottom: '1.25rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <input
                    type="checkbox"
                    id="music-enabled-mobile"
                    checked={musicEnabledInput}
                    onChange={(e) => setMusicEnabledInput(e.target.checked)}
                    style={{ transform: 'scale(1.1)' }}
                  />
                  <label htmlFor="music-enabled-mobile" style={{ fontWeight: 500, color: '#495057' }}>
                    Enable profile music
                  </label>
                </div>

                <div style={{ display: 'flex', gap: '1rem' }}>
                  <button
                    onClick={() => updateProfileMusic(editingMusicUserId)}
                    style={{
                      flex: 1,
                      backgroundColor: '#1dbf73',
                      color: '#fff',
                      padding: '0.875rem 1.5rem',
                      border: 'none',
                      borderRadius: '8px',
                      fontWeight: 600,
                      cursor: 'pointer'
                    }}
                  >
                    Save Changes
                  </button>
                  <button
                    onClick={() => setEditingMusicUserId(null)}
                    style={{
                      flex: 1,
                      backgroundColor: '#fff',
                      color: '#666',
                      padding: '0.875rem 1.5rem',
                      border: '1px solid #ddd',
                      borderRadius: '8px',
                      fontWeight: 600,
                      cursor: 'pointer'
                    }}
                  >
                    Cancel
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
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
          <button
            onClick={triggerImport}
            disabled={importingJobs}
            style={{
              backgroundColor: '#1dbf73',
              color: 'white',
              padding: '10px 20px',
              borderRadius: '8px',
              border: 'none',
              cursor: importingJobs ? 'not-allowed' : 'pointer',
              opacity: importingJobs ? 0.7 : 1,
              fontWeight: '600',
              display: 'flex',
              alignItems: 'center',
              gap: '8px'
            }}
          >
            {importingJobs ? (
              <>
                <div style={{
                  width: '16px',
                  height: '16px',
                  border: '2px solid rgba(255,255,255,0.3)',
                  borderTopColor: 'white',
                  borderRadius: '50%',
                  animation: 'spin 0.8s linear infinite'
                }} />
                Importing...
              </>
            ) : (
              'Import Jobs from RSS'
            )}
          </button>
        </div>
      </header>

      <style>{`
        @keyframes spin {
          to { transform: rotate(360deg); }
        }
      `}</style>

      <div className="data-table-container">
        <div className="table-controls">
          <div className="search-bar">
            <LuSearch className="search-icon" />
            <input 
              type="text" 
              placeholder="Search by title or company..." 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
          <div className="filter-options">
            <label className="admin-filter-label" htmlFor="gig-status-filter">
              Filter by status
            </label>
            <select
              id="gig-status-filter"
              className="table-select"
              value={gigStatusFilter}
              onChange={(e) => setGigStatusFilter(e.target.value)}
            >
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
              <th>Title</th>
              <th>Company</th>
              <th>Category</th>
              <th>Budget</th>
              <th>Source</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filteredData.map(gig => (
              <tr key={gig.id}>
                <td className="gig-title-cell">{gig.title}</td>
                <td>{gig.companyName || 'N/A'}</td>
                <td>{gig.category}</td>
                <td>₦{gig.price?.toLocaleString()}</td>
                <td>
                  <span className={`type-badge ${gig.isImported ? 'admin' : 'user'}`}>
                    {gig.source || 'KRE8'}
                  </span>
                </td>
                <td>
                  <span className={`status-pill ${gig.status}`}>
                    {gig.status}
                  </span>
                </td>
                <td className="actions-cell">
                  {gig.status === 'pending' && (
                    <>
                      <button
                        className="icon-action-btn"
                        style={{ color: '#1dbf73' }}
                        title="Approve Gig"
                        onClick={() => updateGigStatus(gig.id, 'active')}
                      >
                        <LuCircleCheck />
                      </button>
                      <button
                        className="icon-action-btn"
                        style={{ color: '#e74c3c' }}
                        title="Reject Gig"
                        onClick={() => {
                          const reason = window.prompt('Reason for rejection (optional):');
                          updateGigStatus(gig.id, 'flagged', reason);
                        }}
                      >
                        <LuCircleX />
                      </button>
                    </>
                  )}
                  <button
                    className="icon-action-btn"
                    style={{ color: '#3498db' }}
                    title="Edit Gig"
                    onClick={() => openEditGigModal(gig)}
                  >
                    <LuPencil />
                  </button>
                  <button
                    className="icon-action-btn delete"
                    title="Delete Gig"
                    onClick={() => deleteGigAsAdmin(gig.id)}
                  >
                    <LuTrash2 />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        </div>

        {!debouncedSearchQuery && (
          <div className="admin-table-pagination">
            <button
              type="button"
              className="admin-pagination-btn"
              disabled={gigsPage <= 1 || loading}
              onClick={() => setGigsPage((p) => Math.max(1, p - 1))}
            >
              Previous
            </button>
            <span className="admin-pagination-info">
              Page {gigsPage} of {gigsPagination.totalPages}
              {gigsPagination.totalCount > 0 && (
                <> · {gigsPagination.totalCount.toLocaleString()} total gigs</>
              )}
            </span>
            <button
              type="button"
              className="admin-pagination-btn"
              disabled={gigsPage >= gigsPagination.totalPages || loading}
              onClick={() => setGigsPage((p) => p + 1)}
            >
              Next
            </button>
          </div>
        )}
      </div>
    </>
  );

  const renderApplications = () => (
    <>
      <header className="admin-header">
        <h1>Applications</h1>
        <p>Monitor gig applications and project interest</p>
      </header>

      <div className="data-table-container">
        <div className="table-controls">
          <div className="search-bar">
            <LuSearch className="search-icon" />
            <input 
              type="text" 
              placeholder="Search by gig or applicant..." 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
        </div>

        <table className="admin-table">
          <thead>
            <tr>
              <th>Gig Title</th>
              <th>Applicant</th>
              <th>Proposed Rate</th>
              <th>Status</th>
              <th>Applied On</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filteredData.map(app => (
              <tr key={app.id}>
                <td className="gig-title-cell">{app.gig?.title}</td>
                <td>{app.applicant?.fullName}</td>
                <td>₦{app.proposedRate?.toLocaleString()}</td>
                <td>
                  <span className={`status-pill ${app.status}`}>
                    {app.status}
                  </span>
                </td>
                <td>{new Date(app.createdAt).toLocaleDateString()}</td>
                <td className="actions-cell">
                  <button className="icon-action-btn" title="View Details">
                    <LuEllipsisVertical />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );

  const renderModeration = () => (
    <>
      <header className="admin-header">
        <h1>Moderation</h1>
        <p>Review reports and platform flags</p>
      </header>

      <div className="data-table-container">
        <div className="table-controls">
          <div className="search-bar">
            <LuSearch className="search-icon" />
            <input 
              type="text" 
              placeholder="Search by reason or reporter..." 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
        </div>

        <table className="admin-table">
          <thead>
            <tr>
              <th>Type</th>
              <th>Reason</th>
              <th>Reporter</th>
              <th>Reported Item/User</th>
              <th>Status</th>
              <th>Date</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filteredData.map(report => (
              <tr key={report.id}>
                <td>
                  <span className="type-badge admin">{report.type}</span>
                </td>
                <td className="report-reason-cell">{report.reason}</td>
                <td>{report.reporter?.fullName}</td>
                <td>{report.reportedUser?.fullName || 'N/A'}</td>
                <td>
                  <span className={`status-pill ${report.status}`}>
                    {report.status}
                  </span>
                </td>
                <td>{new Date(report.createdAt).toLocaleDateString()}</td>
                <td className="actions-cell">
                  {report.reportedUser && (
                    <button
                      className="icon-action-btn"
                      title="Edit Reported User's Profile"
                      onClick={() => {
                        setEditingProfileUserId(report.reportedUser.id);
                      }}
                    >
                      <LuPencil />
                    </button>
                  )}
                  <button className="icon-action-btn" title="Resolve Report">
                    <LuCircleCheck />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );

  const renderNewsletter = () => (
    <>
      <header className="admin-header">
        <div>
          <h1>Newsletter</h1>
          <p>Send newsletters to subscribed users</p>
        </div>
      </header>

      <div style={{
        backgroundColor: 'white',
        borderRadius: '12px',
        padding: '24px',
        boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
        marginBottom: '24px'
      }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          <div>
            <label style={{ display: 'block', marginBottom: '8px', fontWeight: 600, color: '#1f2937' }}>
              Subject *
            </label>
            <input
              type="text"
              name="subject"
              value={newsletterForm.subject}
              onChange={handleNewsletterFormChange}
              placeholder="Enter newsletter subject"
              style={{
                width: '100%',
                padding: '12px',
                border: '1px solid #e5e7eb',
                borderRadius: '8px',
                fontSize: '14px',
                outline: 'none',
                transition: 'border-color 0.2s'
              }}
              onFocus={(e) => e.currentTarget.style.borderColor = '#6366f1'}
              onBlur={(e) => e.currentTarget.style.borderColor = '#e5e7eb'}
            />
          </div>

          <div>
            <label style={{ display: 'block', marginBottom: '8px', fontWeight: 600, color: '#1f2937' }}>
              Target Audience
            </label>
            <select
              name="userType"
              value={newsletterForm.userType}
              onChange={handleNewsletterFormChange}
              style={{
                width: '100%',
                padding: '12px',
                border: '1px solid #e5e7eb',
                borderRadius: '8px',
                fontSize: '14px',
                outline: 'none',
                backgroundColor: 'white',
                cursor: 'pointer'
              }}
            >
              <option value="all">All Subscribed Users</option>
              <option value="freelancer">Freelancers Only</option>
              <option value="company">Companies Only</option>
              <option value="professional">Professionals Only</option>
              <option value="client">Clients Only</option>
            </select>
          </div>

          <div>
            <label style={{ display: 'block', marginBottom: '8px', fontWeight: 600, color: '#1f2937' }}>
              Email Content *
            </label>
            <textarea
              name="html"
              value={newsletterForm.html}
              onChange={handleNewsletterFormChange}
              placeholder="Enter your newsletter content here...&#10;&#10;Line breaks will be preserved automatically.&#10;&#10;Use double line breaks for new paragraphs."
              rows={12}
              style={{
                width: '100%',
                padding: '12px',
                border: '1px solid #e5e7eb',
                borderRadius: '8px',
                fontSize: '14px',
                fontFamily: 'inherit',
                outline: 'none',
                resize: 'vertical',
                transition: 'border-color 0.2s'
              }}
              onFocus={(e) => e.currentTarget.style.borderColor = '#6366f1'}
              onBlur={(e) => e.currentTarget.style.borderColor = '#e5e7eb'}
            />
            <p style={{ fontSize: '12px', color: '#6b7280', marginTop: '6px' }}>
              Tip: Line breaks will be preserved automatically. An unsubscribe link will be added to the bottom of every email.
            </p>
          </div>

          <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end' }}>
            <button
              onClick={() => setNewsletterForm({ subject: '', html: '', userType: 'all' })}
              disabled={sendingNewsletter}
              style={{
                padding: '12px 24px',
                borderRadius: '8px',
                border: '1px solid #e5e7eb',
                backgroundColor: 'white',
                color: '#374151',
                fontWeight: 600,
                cursor: sendingNewsletter ? 'not-allowed' : 'pointer',
                opacity: sendingNewsletter ? 0.5 : 1,
                transition: 'all 0.2s'
              }}
            >
              Clear
            </button>
            <button
              onClick={sendNewsletter}
              disabled={sendingNewsletter}
              style={{
                padding: '12px 24px',
                borderRadius: '8px',
                border: 'none',
                backgroundColor: '#6366f1',
                color: 'white',
                fontWeight: 600,
                cursor: sendingNewsletter ? 'not-allowed' : 'pointer',
                opacity: sendingNewsletter ? 0.7 : 1,
                transition: 'all 0.2s',
                display: 'flex',
                alignItems: 'center',
                gap: '8px'
              }}
            >
              {sendingNewsletter ? (
                <>
                  <div style={{
                    width: '16px',
                    height: '16px',
                    border: '2px solid rgba(255,255,255,0.3)',
                    borderTopColor: 'white',
                    borderRadius: '50%',
                    animation: 'spin 0.8s linear infinite'
                  }} />
                  Sending...
                </>
              ) : (
                <>
                  <LuMail size={18} />
                  Send Newsletter
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Newsletter History */}
      <div style={{
        backgroundColor: 'white',
        borderRadius: '12px',
        padding: '24px',
        boxShadow: '0 1px 3px rgba(0,0,0,0.1)'
      }}>
        <h3 style={{ marginBottom: '16px', color: '#1f2937' }}>Newsletter History</h3>
        {loadingHistory ? (
          <div style={{ textAlign: 'center', padding: '40px', color: '#6b7280' }}>
            Loading history...
          </div>
        ) : newsletterHistory.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '40px', color: '#6b7280' }}>
            No newsletters sent yet
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {newsletterHistory.map(newsletter => (
              <div
                key={newsletter.id}
                style={{
                  padding: '16px',
                  border: '1px solid #e5e7eb',
                  borderRadius: '8px',
                  backgroundColor: '#f9fafb'
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '8px' }}>
                  <div>
                    <h4 style={{ margin: 0, color: '#1f2937', fontWeight: 600 }}>{newsletter.subject}</h4>
                    <p style={{ margin: '4px 0 0 0', fontSize: '12px', color: '#6b7280' }}>
                      {new Date(newsletter.sentAt).toLocaleString()}
                    </p>
                  </div>
                  <div style={{
                    padding: '4px 12px',
                    backgroundColor: '#dbeafe',
                    color: '#1e40af',
                    borderRadius: '12px',
                    fontSize: '12px',
                    fontWeight: 600
                  }}>
                    {newsletter.totalSent} sent
                  </div>
                </div>
                {newsletter.sender && (
                  <p style={{ margin: '4px 0 0 0', fontSize: '12px', color: '#6b7280' }}>
                    Sent by: {newsletter.sender.fullName} ({newsletter.sender.email})
                  </p>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </>
  );

  const renderHeroVideos = () => (
    <>
      <header className="admin-header">
        <div>
          <h1>Hero Videos</h1>
          <p>Manage homepage video carousel (max 4 videos)</p>
        </div>
      </header>

      <div style={{
        backgroundColor: 'white',
        borderRadius: '12px',
        padding: '24px',
        boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
        marginBottom: '24px'
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
          <h3 style={{ margin: 0, color: '#1f2937' }}>Upload New Video</h3>
          <span style={{
            fontSize: '12px',
            color: heroVideos.length >= 4 ? '#ef4444' : '#6b7280',
            fontWeight: 600
          }}>
            {heroVideos.length}/4 uploaded videos
          </span>
        </div>

        <div style={{
          border: '2px dashed #e5e7eb',
          borderRadius: '8px',
          padding: '40px',
          textAlign: 'center',
          cursor: heroVideos.length >= 4 ? 'not-allowed' : 'pointer',
          opacity: heroVideos.length >= 4 ? 0.5 : 1,
          transition: 'all 0.2s'
        }}>
          <input
            type="file"
            accept="video/mp4,video/webm,video/ogg"
            onChange={handleVideoUpload}
            disabled={uploadingVideo || heroVideos.length >= 4}
            style={{ display: 'none' }}
            id="video-upload"
          />
          <label
            htmlFor="video-upload"
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: '12px',
              cursor: heroVideos.length >= 4 ? 'not-allowed' : 'pointer'
            }}
          >
            <div style={{
              width: '48px',
              height: '48px',
              borderRadius: '50%',
              backgroundColor: '#f3f4f6',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}>
              {uploadingVideo ? (
                <div style={{
                  width: '24px',
                  height: '24px',
                  border: '2px solid #e5e7eb',
                  borderTopColor: '#6366f1',
                  borderRadius: '50%',
                  animation: 'spin 0.8s linear infinite'
                }} />
              ) : (
                <LuUpload size={24} style={{ color: '#6b7280' }} />
              )}
            </div>
            <div>
              <p style={{ margin: 0, fontWeight: 600, color: '#1f2937' }}>
                {uploadingVideo ? 'Uploading...' : 'Click to upload video'}
              </p>
              <p style={{ margin: '4px 0 0 0', fontSize: '12px', color: '#6b7280' }}>
                MP4, WebM, or OGG (max 100MB)
              </p>
            </div>
          </label>
        </div>

        {heroVideos.length >= 4 && (
          <p style={{
            marginTop: '12px',
            fontSize: '12px',
            color: '#ef4444',
            textAlign: 'center',
            fontWeight: 600
          }}>
            Maximum of 4 videos reached. Delete or deactivate a video first.
          </p>
        )}
      </div>

      {/* Video List */}
      <div style={{
        backgroundColor: 'white',
        borderRadius: '12px',
        padding: '24px',
        boxShadow: '0 1px 3px rgba(0,0,0,0.1)'
      }}>
        <div style={{ marginBottom: '16px' }}>
          <h3 style={{ margin: 0, color: '#1f2937' }}>Uploaded Videos</h3>
          <p style={{ margin: '4px 0 0 0', fontSize: '12px', color: '#6b7280' }}>
            Default hero-demo.mp4 is always shown first on the homepage
          </p>
        </div>
        {loadingVideos ? (
          <div style={{ textAlign: 'center', padding: '40px', color: '#6b7280' }}>
            Loading videos...
          </div>
        ) : heroVideos.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '40px', color: '#6b7280' }}>
            No videos uploaded yet
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {heroVideos.map((video, index) => (
              <div
                key={video.id}
                draggable
                onDragStart={(e) => handleDragStart(e, video.id)}
                onDragOver={handleDragOver}
                onDrop={(e) => handleDrop(e, video.id)}
                style={{
                  padding: '16px',
                  border: '1px solid #e5e7eb',
                  borderRadius: '8px',
                  backgroundColor: '#f9fafb',
                  display: 'flex',
                  gap: '16px',
                  alignItems: 'center',
                  cursor: 'grab',
                  transition: 'all 0.2s'
                }}
              >
                <LuGripVertical size={20} style={{ color: '#9ca3af', flexShrink: 0 }} />
                <div style={{
                  width: '120px',
                  height: '68px',
                  borderRadius: '6px',
                  overflow: 'hidden',
                  flexShrink: 0,
                  backgroundColor: '#000'
                }}>
                  <video
                    src={video.url}
                    muted
                    style={{
                      width: '100%',
                      height: '100%',
                      objectFit: 'cover'
                    }}
                  />
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
                    <span style={{ fontWeight: 600, color: '#1f2937' }}>
                      Video #{index + 1}
                    </span>
                    <span style={{
                      padding: '2px 8px',
                      borderRadius: '12px',
                      fontSize: '10px',
                      fontWeight: 600,
                      backgroundColor: video.isActive ? '#dbeafe' : '#f3f4f6',
                      color: video.isActive ? '#1e40af' : '#6b7280'
                    }}>
                      {video.isActive ? 'Active' : 'Inactive'}
                    </span>
                  </div>
                  <p style={{ margin: 0, fontSize: '12px', color: '#6b7280', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {video.url}
                  </p>
                  <p style={{ margin: '4px 0 0 0', fontSize: '11px', color: '#9ca3af' }}>
                    Uploaded: {new Date(video.createdAt).toLocaleDateString()}
                  </p>
                </div>
                <div style={{ display: 'flex', gap: '8px', flexShrink: 0 }}>
                  <button
                    onClick={() => handleToggleVideo(video.id)}
                    title={video.isActive ? 'Deactivate' : 'Activate'}
                    style={{
                      padding: '8px',
                      borderRadius: '6px',
                      border: '1px solid #e5e7eb',
                      backgroundColor: 'white',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      transition: 'all 0.2s'
                    }}
                  >
                    {video.isActive ? (
                      <LuToggleRight size={18} style={{ color: '#10b981' }} />
                    ) : (
                      <LuToggleLeft size={18} style={{ color: '#9ca3af' }} />
                    )}
                  </button>
                  <button
                    onClick={() => handleDeleteVideo(video.id)}
                    title="Delete"
                    style={{
                      padding: '8px',
                      borderRadius: '6px',
                      border: '1px solid #e5e7eb',
                      backgroundColor: 'white',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      transition: 'all 0.2s'
                    }}
                  >
                    <LuTrash2 size={18} style={{ color: '#ef4444' }} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </>
  );

  // Find the user we're editing
  const editingUser = editingProfileUserId 
    ? (activeTab === 'users' ? data : data.flatMap(r => [r.reporter, r.reportedUser].filter(Boolean)))
        .find(u => u.id === editingProfileUserId)
    : null;

  return (
    <div className="admin-dashboard-layout">
      {/* Mobile Sidebar Overlay */}
      {sidebarOpen && (
        <div 
          className="admin-sidebar-overlay" 
          onClick={() => setSidebarOpen(false)}
        />
      )}
      
      {/* Sidebar */}
      <aside className={`admin-sidebar ${sidebarOpen ? 'open' : ''}`}>
        <div className="admin-sidebar-logo" onClick={() => { navigate('/'); setSidebarOpen(false); }} style={{ cursor: 'pointer' }}>
          <div className="admin-brand-mark">
            <img src="/Logo.png" alt="" className="admin-brand-logo-img" />
          </div>
          <div className="admin-sidebar-logo-text">
            <span className="logo-text">KRE8</span>
            <span className="admin-badge">Admin</span>
          </div>
        </div>

        <nav className="admin-sidebar-nav">
          <button 
            onClick={() => { setActiveTab('overview'); setSidebarOpen(false); }} 
            className={`nav-item ${activeTab === 'overview' ? 'active' : ''}`}
          >
            <LuLayoutDashboard className="nav-icon" />
            <span>Overview</span>
          </button>
          <button 
            onClick={() => { setActiveTab('users'); setSidebarOpen(false); }} 
            className={`nav-item ${activeTab === 'users' ? 'active' : ''}`}
          >
            <LuUsers className="nav-icon" />
            <span>Users</span>
          </button>
          <button 
            onClick={() => { setActiveTab('gigs'); setSidebarOpen(false); }} 
            className={`nav-item ${activeTab === 'gigs' ? 'active' : ''}`}
          >
            <LuBriefcase className="nav-icon" />
            <span>Gigs</span>
          </button>
          <button 
            onClick={() => { setActiveTab('applications'); setSidebarOpen(false); }} 
            className={`nav-item ${activeTab === 'applications' ? 'active' : ''}`}
          >
            <LuFileText className="nav-icon" />
            <span>Applications</span>
          </button>
          <button 
            onClick={() => { setActiveTab('moderation'); setSidebarOpen(false); }} 
            className={`nav-item ${activeTab === 'moderation' ? 'active' : ''}`}
          >
            <LuFlag className="nav-icon" />
            <span>Moderation</span>
          </button>
          <button
            onClick={() => { setActiveTab('newsletter'); setSidebarOpen(false); }}
            className={`nav-item ${activeTab === 'newsletter' ? 'active' : ''}`}
          >
            <LuMail className="nav-icon" />
            <span>Newsletter</span>
          </button>
          <button
            onClick={() => { setActiveTab('heroVideos'); setSidebarOpen(false); }}
            className={`nav-item ${activeTab === 'heroVideos' ? 'active' : ''}`}
          >
            <LuVideo className="nav-icon" />
            <span>Hero Videos</span>
          </button>
        </nav>

        <div className="admin-sidebar-footer">
          <button className="sign-out-btn" onClick={handleSignOut}>
            <LuLogOut className="nav-icon" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="admin-main-content">
        {/* Mobile Header with Hamburger */}
        <div className="admin-mobile-header">
          <button 
            className="hamburger-btn"
            onClick={() => setSidebarOpen(true)}
            aria-label="Open menu"
          >
            <LuMenu />
          </button>
          <h2>Admin Dashboard</h2>
        </div>
        
        {loading ? (
          <div className="loading-state">
            <div className="spinner"></div>
            <p>Fetching data...</p>
          </div>
        ) : (
          <>
            {activeTab === 'overview' && renderOverview()}
            {activeTab === 'users' && renderUsers()}
            {activeTab === 'gigs' && renderGigs()}
            {activeTab === 'applications' && renderApplications()}
            {activeTab === 'moderation' && renderModeration()}
            {activeTab === 'newsletter' && renderNewsletter()}
            {activeTab === 'heroVideos' && renderHeroVideos()}
          </>
        )}
      </main>

      {/* Edit Profile Modal */}
      {editingUser && (
        <EditProfileModal
          isOpen={!!editingUser}
          onClose={() => setEditingProfileUserId(null)}
          user={editingUser}
          onUpdateProfile={adminUpdateProfile}
        />
      )}

      {/* Edit Gig Modal */}
      {editingGig && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(0,0,0,0.5)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1000
        }} onClick={closeEditGigModal}>
          <div style={{
            backgroundColor: 'white',
            borderRadius: '12px',
            padding: '24px',
            width: '90%',
            maxWidth: '700px',
            maxHeight: '90vh',
            overflowY: 'auto'
          }} onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
              <h2 style={{ margin: 0, fontSize: '24px', fontWeight: 600 }}>Edit Gig</h2>
              <button 
                onClick={closeEditGigModal}
                style={{
                  background: 'none',
                  border: 'none',
                  fontSize: '24px',
                  cursor: 'pointer',
                  color: '#666'
                }}
              >
                <LuX />
              </button>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div>
                <label style={{ display: 'block', marginBottom: '6px', fontWeight: 500 }}>Title *</label>
                <input
                  type="text"
                  name="title"
                  value={gigFormData.title}
                  onChange={handleGigFormChange}
                  style={{
                    width: '100%',
                    padding: '10px',
                    border: '1px solid #ddd',
                    borderRadius: '8px',
                    fontSize: '14px'
                  }}
                />
              </div>

              <div>
                <label style={{ display: 'block', marginBottom: '6px', fontWeight: 500 }}>Description *</label>
                <textarea
                  name="description"
                  value={gigFormData.description}
                  onChange={handleGigFormChange}
                  rows={4}
                  style={{
                    width: '100%',
                    padding: '10px',
                    border: '1px solid #ddd',
                    borderRadius: '8px',
                    fontSize: '14px',
                    resize: 'vertical'
                  }}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                <div>
                  <label style={{ display: 'block', marginBottom: '6px', fontWeight: 500 }}>Category *</label>
                  <input
                    type="text"
                    name="category"
                    list="admin-gig-category-suggestions"
                    value={gigFormData.category}
                    onChange={handleGigFormChange}
                    placeholder="Type or select a category"
                    style={{
                      width: '100%',
                      padding: '10px',
                      border: '1px solid #ddd',
                      borderRadius: '8px',
                      fontSize: '14px'
                    }}
                  />
                  <datalist id="admin-gig-category-suggestions">
                    {GIG_CATEGORY_SUGGESTIONS.map((category) => (
                      <option key={category} value={category} />
                    ))}
                  </datalist>
                </div>

                <div>
                  <label style={{ display: 'block', marginBottom: '6px', fontWeight: 500 }}>Price (₦)</label>
                  <input
                    type="number"
                    name="price"
                    value={gigFormData.price}
                    onChange={handleGigFormChange}
                    style={{
                      width: '100%',
                      padding: '10px',
                      border: '1px solid #ddd',
                      borderRadius: '8px',
                      fontSize: '14px'
                    }}
                  />
                </div>
              </div>

              <div>
                <label style={{ display: 'block', marginBottom: '6px', fontWeight: 500 }}>Company Name</label>
                <input
                  type="text"
                  name="companyName"
                  value={gigFormData.companyName}
                  onChange={handleGigFormChange}
                  style={{
                    width: '100%',
                    padding: '10px',
                    border: '1px solid #ddd',
                    borderRadius: '8px',
                    fontSize: '14px'
                  }}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                <div>
                  <label style={{ display: 'block', marginBottom: '6px', fontWeight: 500 }}>Location</label>
                  <input
                    type="text"
                    name="location"
                    value={gigFormData.location}
                    onChange={handleGigFormChange}
                    style={{
                      width: '100%',
                      padding: '10px',
                      border: '1px solid #ddd',
                      borderRadius: '8px',
                      fontSize: '14px'
                    }}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', marginBottom: '6px', fontWeight: 500 }}>Work Arrangement</label>
                  <select
                    name="workArrangement"
                    value={gigFormData.workArrangement}
                    onChange={handleGigFormChange}
                    style={{
                      width: '100%',
                      padding: '10px',
                      border: '1px solid #ddd',
                      borderRadius: '8px',
                      fontSize: '14px'
                    }}
                  >
                    <option value="">Select</option>
                    <option value="Remote">Remote</option>
                    <option value="On-site">On-site</option>
                    <option value="Hybrid">Hybrid</option>
                  </select>
                </div>
              </div>

              <div>
                <label style={{ display: 'block', marginBottom: '6px', fontWeight: 500 }}>Skills</label>
                <input
                  type="text"
                  name="skills"
                  value={gigFormData.skills}
                  onChange={handleGigFormChange}
                  placeholder="Comma-separated"
                  style={{
                    width: '100%',
                    padding: '10px',
                    border: '1px solid #ddd',
                    borderRadius: '8px',
                    fontSize: '14px'
                  }}
                />
              </div>

              <div>
                <label style={{ display: 'block', marginBottom: '6px', fontWeight: 500 }}>Mode of Application</label>
                <textarea
                  name="modeOfApplication"
                  value={gigFormData.modeOfApplication}
                  onChange={handleGigFormChange}
                  rows={3}
                  style={{
                    width: '100%',
                    padding: '10px',
                    border: '1px solid #ddd',
                    borderRadius: '8px',
                    fontSize: '14px',
                    resize: 'vertical'
                  }}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                <div>
                  <label style={{ display: 'block', marginBottom: '6px', fontWeight: 500 }}>Status</label>
                  <select
                    name="status"
                    value={gigFormData.status}
                    onChange={handleGigFormChange}
                    style={{
                      width: '100%',
                      padding: '10px',
                      border: '1px solid #ddd',
                      borderRadius: '8px',
                      fontSize: '14px'
                    }}
                  >
                    <option value="pending">Pending</option>
                    <option value="active">Active</option>
                    <option value="paused">Paused</option>
                    <option value="completed">Completed</option>
                    <option value="flagged">Flagged</option>
                  </select>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <input
                    type="checkbox"
                    id="negotiable"
                    name="negotiable"
                    checked={gigFormData.negotiable}
                    onChange={handleGigFormChange}
                  />
                  <label htmlFor="negotiable" style={{ marginBottom: 0 }}>Price Negotiable</label>
                </div>
              </div>

              <div>
                <label style={{ display: 'block', marginBottom: '6px', fontWeight: 500 }}>Admin Notes</label>
                <textarea
                  name="adminNotes"
                  value={gigFormData.adminNotes}
                  onChange={handleGigFormChange}
                  rows={2}
                  style={{
                    width: '100%',
                    padding: '10px',
                    border: '1px solid #ddd',
                    borderRadius: '8px',
                    fontSize: '14px',
                    resize: 'vertical'
                  }}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px', marginTop: '24px' }}>
                <button
                  onClick={closeEditGigModal}
                  style={{
                    padding: '10px 24px',
                    borderRadius: '8px',
                    border: '1px solid #ddd',
                    backgroundColor: 'white',
                    cursor: 'pointer',
                    fontWeight: 500
                  }}
                >
                  Cancel
                </button>
                <button
                  onClick={saveGigChanges}
                  style={{
                    padding: '10px 24px',
                    borderRadius: '8px',
                    border: 'none',
                    backgroundColor: '#1dbf73',
                    color: 'white',
                    cursor: 'pointer',
                    fontWeight: 500
                  }}
                >
                  Save Changes
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminDashboard;
