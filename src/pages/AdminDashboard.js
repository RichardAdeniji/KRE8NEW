import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import { useUser } from '../context/UserContext';
import { buildApiUrl } from '../utils/api';
import { formatNaira } from '../utils/money';
import EditProfileModal from '../components/EditProfileModal';
import EngagementOverTime from '../components/admin/EngagementOverTime';
import MetricsPeriodFilter from '../components/admin/MetricsPeriodFilter';
import { AdminDashboardSkeleton } from '../components/Skeleton';
import AdminDropSales from '../components/admin/AdminDropSales';
import AdminPaystackBalance from '../components/admin/AdminPaystackBalance';
import {
  LuLayoutDashboard,
  LuUsers,
  LuFlag,
  LuLogOut,
  LuClock,
  LuCircleCheck,
  LuSearch,
  LuShieldAlert,
  LuTrash2,
  LuPencil,
  LuMenu,
  LuChevronDown,
  LuMail,
  LuPackage,
  LuWallet,
} from 'react-icons/lu';
import './AdminDashboard.css';

const ACCOUNT_TYPES = ['creative', 'admin', 'super_admin'];
const PLATFORM_ROLES = ['user', 'admin', 'moderator'];

function hasAdminDashboardAccess(u) {
  if (!u) return false;
  const role = String(u.role || '').toLowerCase();
  const userType = String(u.userType || '').toLowerCase();
  return role === 'admin' || role === 'super_admin' || userType === 'admin' || userType === 'super_admin';
}

function isSuperAdmin(u) {
  return u?.userType === 'super_admin';
}

function targetHasAdminAccess(u) {
  return u?.role === 'admin' || (u?.userType && ['admin', 'super_admin'].includes(u.userType));
}

function formatRoleLabel(value) {
  if (!value) return 'Not set';
  return value.replace(/_/g, ' ').replace(/\b\w/g, (ch) => ch.toUpperCase());
}

function periodLabel(period) {
  if (period === '7d') return 'last 7 days';
  if (period === '90d') return 'last 90 days';
  if (period === 'all') return 'all time';
  return 'last 30 days';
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
  const [statusFilter, setStatusFilter] = useState('all');
  const [usersPage, setUsersPage] = useState(1);
  const [usersPagination, setUsersPagination] = useState({ totalPages: 1, totalCount: 0 });
  const [exportingDb, setExportingDb] = useState(false);
  const [exportMenuOpen, setExportMenuOpen] = useState(null);
  const [updatingRolesUserId, setUpdatingRolesUserId] = useState(null);
  const [editingProfileUserId, setEditingProfileUserId] = useState(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [engagementData, setEngagementData] = useState([]);
  const [metricsPeriod, setMetricsPeriod] = useState('30d');
  const [newsletterForm, setNewsletterForm] = useState({ subject: '', html: '', userType: 'all' });
  const [sendingNewsletter, setSendingNewsletter] = useState(false);
  const [newsletterHistory, setNewsletterHistory] = useState([]);
  const [loadingHistory, setLoadingHistory] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearchQuery(searchQuery), 300);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  useEffect(() => {
    if (!isAuthenticated || !user || !hasAdminDashboardAccess(user)) {
      navigate('/admin/login');
      return;
    }
    fetchDashboardData();
    if (activeTab === 'newsletter') fetchNewsletterHistory();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAuthenticated, user, navigate, activeTab, userTypeFilter, debouncedSearchQuery, metricsPeriod, statusFilter, usersPage]);

  useEffect(() => {
    setSearchQuery('');
  }, [activeTab]);
  useEffect(() => {
    setUsersPage(1);
  }, [userTypeFilter, statusFilter, debouncedSearchQuery]);

  const fetchDashboardData = async () => {
    const isInitialLoad = !stats;
    if (isInitialLoad) setLoading(true);
    try {
      const token = localStorage.getItem('kre8_token');
      const statsRes = await fetch(buildApiUrl(`/admin/stats?period=${metricsPeriod}`), {
        headers: { Authorization: `Bearer ${token}` },
      });
      const statsData = await statsRes.json();
      if (statsData.success) setStats(statsData.stats);

      if (activeTab === 'overview') {
        const engagementRes = await fetch(
          buildApiUrl(`/admin/engagement-over-time?period=${metricsPeriod}`),
          { headers: { Authorization: `Bearer ${token}` } }
        );
        const engagementJson = await engagementRes.json();
        if (engagementJson.success) setEngagementData(engagementJson.data);
      }

      if (activeTab === 'users') {
        const usersParams = new URLSearchParams();
        usersParams.set('page', usersPage.toString());
        usersParams.set('limit', '50');
        if (userTypeFilter !== 'all') usersParams.set('userType', userTypeFilter);
        if (statusFilter !== 'all') usersParams.set('status', statusFilter);
        if (debouncedSearchQuery) usersParams.set('search', debouncedSearchQuery);
        const res = await fetch(buildApiUrl(`/admin/users?${usersParams}`), {
          headers: { Authorization: `Bearer ${token}` },
        });
        const json = await res.json();
        if (res.ok && json.success) {
          setData(json.users || []);
          setUsersPagination({
            totalPages: json.totalPages || 1,
            totalCount: json.totalCount ?? 0,
          });
        } else {
          toast.error(json.message || 'Failed to load users');
          setData([]);
          setUsersPagination({ totalPages: 1, totalCount: 0 });
        }
      } else if (activeTab === 'moderation') {
        const res = await fetch(buildApiUrl('/admin/reports'), {
          headers: { Authorization: `Bearer ${token}` },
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
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(body),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        toast.error(json.message || 'Failed to update roles');
        return;
      }
      toast.success(json.message || 'Roles updated');
      setData((prev) => prev.map((row) => (row.id === targetUserId ? { ...row, ...json.user } : row)));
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
        body: JSON.stringify({ reason }),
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
        headers: { Authorization: `Bearer ${token}` },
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
    if (!window.confirm('Delete this account? This cannot be undone.')) return;
    try {
      const token = localStorage.getItem('kre8_token');
      const res = await fetch(buildApiUrl(`/admin/users/${targetUserId}`), {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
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
        body: JSON.stringify(formData),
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

  const triggerExport = async (format) => {
    setExportingDb(true);
    setExportMenuOpen(null);
    try {
      const token = localStorage.getItem('kre8_token');
      const res = await fetch(buildApiUrl(`/admin/export?type=${encodeURIComponent(format)}`), {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) {
        let errMsg = 'Export failed';
        try {
          errMsg = (await res.json())?.message || errMsg;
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
      a.download =
        match?.[1] || `kre8-db-export-${Date.now()}.${format === 'both' ? 'zip' : format}`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(objectUrl), 10000);
      toast.success(
        `Database exported successfully (${format === 'both' ? 'JSON + SQL (ZIP)' : format.toUpperCase()})`
      );
    } catch (err) {
      console.error('Export error:', err);
      toast.error('Network error while exporting. Please try again.');
    } finally {
      setExportingDb(false);
    }
  };

  const handleSignOut = () => {
    logout();
    navigate('/admin/login');
  };

  const fetchNewsletterHistory = async () => {
    setLoadingHistory(true);
    try {
      const token = localStorage.getItem('kre8_token');
      const res = await fetch(buildApiUrl('/admin/newsletter/history'), {
        headers: { Authorization: `Bearer ${token}` },
      });
      const json = await res.json();
      if (json.success) setNewsletterHistory(json.history || json.items || []);
    } catch (e) {
      console.error(e);
    } finally {
      setLoadingHistory(false);
    }
  };

  const sendNewsletter = async () => {
    if (!newsletterForm.subject.trim() || !newsletterForm.html.trim()) {
      toast.error('Subject and body are required');
      return;
    }
    setSendingNewsletter(true);
    try {
      const token = localStorage.getItem('kre8_token');
      const res = await fetch(buildApiUrl('/admin/newsletter/send'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(newsletterForm),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        toast.error(json.message || 'Failed to send newsletter');
        return;
      }
      toast.success(json.message || 'Newsletter sent');
      setNewsletterForm({ subject: '', html: '', userType: 'all' });
      fetchNewsletterHistory();
    } catch {
      toast.error('Network error. Please try again.');
    } finally {
      setSendingNewsletter(false);
    }
  };

  const editingUser = editingProfileUserId ? data.find((u) => u.id === editingProfileUserId) : null;
  const usersInPeriod = stats?.newUsers ?? 0;
  const creatorsInPeriod = stats?.newCreators ?? 0;
  const usersAllTime = stats?.totalUsers ?? 0;

  const renderOverview = () => (
    <>
      <header className="admin-header">
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-start',
            flexWrap: 'wrap',
            gap: 12,
          }}
        >
          <div>
            <h1>Overview</h1>
            <p>Platform health at a glance</p>
          </div>
          <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
            <MetricsPeriodFilter value={metricsPeriod} onChange={setMetricsPeriod} />
            <div style={{ position: 'relative' }}>
              <button
                type="button"
                className="admin-primary-btn"
                onClick={() => setExportMenuOpen(exportMenuOpen === 'overview' ? null : 'overview')}
                disabled={exportingDb}
              >
                {exportingDb ? 'Exporting...' : 'Export Database'}
                <LuChevronDown size={14} style={{ marginLeft: 8, opacity: 0.7 }} />
              </button>
              {exportMenuOpen === 'overview' && (
                <>
                  <div
                    onClick={() => setExportMenuOpen(null)}
                    style={{ position: 'fixed', inset: 0, zIndex: 90 }}
                  />
                  <div
                    className="admin-dropdown-menu"
                    style={{ position: 'absolute', top: 'calc(100% + 6px)', right: 0, zIndex: 100 }}
                  >
                    {[
                      { key: 'both', label: 'JSON + SQL (ZIP)' },
                      { key: 'json', label: 'JSON' },
                      { key: 'sql', label: 'SQL' },
                    ].map((opt) => (
                      <button
                        key={opt.key}
                        type="button"
                        className="dropdown-item"
                        onClick={() => triggerExport(opt.key)}
                        disabled={exportingDb}
                      >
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
        <div className="stat-card">
          <div className="stat-icon-wrapper blue">
            <LuUsers />
          </div>
          <span className="stat-value">{usersInPeriod}</span>
          <span className="stat-label">New users</span>
          <span className="stat-note">
            {creatorsInPeriod} creators · {periodLabel(metricsPeriod)}
            {usersAllTime ? ` · ${usersAllTime} all-time` : ''}
          </span>
        </div>
        <div className="stat-card">
          <div className="stat-icon-wrapper purple">
            <LuPackage />
          </div>
          <span className="stat-value">{stats?.dropsPublished ?? 0}</span>
          <span className="stat-label">Drops published</span>
          <span className="stat-note">{stats?.liveDrops ?? 0} live now</span>
        </div>
        <div className="stat-card">
          <div className="stat-icon-wrapper orange">
            <LuCircleCheck />
          </div>
          <span className="stat-value">{stats?.paidUnlocks ?? 0}</span>
          <span className="stat-label">Paid unlocks</span>
          <span className="stat-note">{stats?.qualifiedViews ?? 0} qualified views</span>
        </div>
        <div className="stat-card">
          <div className="stat-icon-wrapper green">
            <LuWallet />
          </div>
          <span className="stat-value">{formatNaira(stats?.grossRevenueKobo || 0)}</span>
          <span className="stat-label">Gross volume</span>
          <span className="stat-note">{stats?.salesCount ?? 0} paid unlocks</span>
        </div>
      </div>

      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-icon-wrapper green">
            <LuWallet />
          </div>
          <span className="stat-value">{formatNaira(stats?.commissionKobo || 0)}</span>
          <span className="stat-label">Platform commission</span>
          <span className="stat-note">KRE8 take-home</span>
        </div>
        <div className="stat-card">
          <div className="stat-icon-wrapper purple">
            <LuWallet />
          </div>
          <span className="stat-value">{formatNaira(stats?.creatorNetKobo || 0)}</span>
          <span className="stat-label">Creator earnings</span>
          <span className="stat-note">Gross minus fees</span>
        </div>
        <div className="stat-card">
          <div className="stat-icon-wrapper orange">
            <LuClock />
          </div>
          <span className="stat-value">{formatNaira(stats?.pendingPayoutsKobo || 0)}</span>
          <span className="stat-label">Pending payouts</span>
          <span className="stat-note">Awaiting processing</span>
        </div>
        <div className="stat-card">
          <div className="stat-icon-wrapper blue">
            <LuFlag />
          </div>
          <span className="stat-value">
            {stats?.openReports ?? stats?.newReports ?? stats?.reports ?? 0}
          </span>
          <span className="stat-label">Open reports</span>
          <span className="stat-note">Moderation queue</span>
        </div>
      </div>

      <AdminPaystackBalance />
      <EngagementOverTime data={engagementData} period={metricsPeriod} />
    </>
  );

  const renderNewsletter = () => (
    <>
      <header className="admin-header">
        <h1>Newsletter</h1>
        <p>Send by audience: all, creatives, staff, or test (super admin only)</p>
      </header>
      <div className="detail-section" style={{ marginBottom: 16 }}>
        <h3>Compose</h3>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <input
            type="text"
            placeholder="Subject"
            value={newsletterForm.subject}
            onChange={(e) => setNewsletterForm((f) => ({ ...f, subject: e.target.value }))}
            style={{ padding: 12, border: '2px solid var(--color-line)', borderRadius: 12 }}
          />
          <textarea
            placeholder="HTML or plain text body"
            rows={8}
            value={newsletterForm.html}
            onChange={(e) => setNewsletterForm((f) => ({ ...f, html: e.target.value }))}
            style={{
              padding: 12,
              border: '2px solid var(--color-line)',
              borderRadius: 12,
              fontFamily: 'inherit',
            }}
          />
          <select
            value={newsletterForm.userType}
            onChange={(e) => setNewsletterForm((f) => ({ ...f, userType: e.target.value }))}
            className="table-select"
            aria-label="Newsletter audience"
          >
            <option value="all">All subscribers</option>
            <option value="creative">Creatives only</option>
            <option value="staff">Staff only (admins + super admins)</option>
            <option value="test">Test — super admin only</option>
          </select>
          <button
            type="button"
            className="admin-primary-btn"
            disabled={sendingNewsletter}
            onClick={sendNewsletter}
          >
            {sendingNewsletter ? 'Sending…' : 'Send newsletter'}
          </button>
        </div>
      </div>
      <div className="detail-section">
        <h3>Recent sends</h3>
        {loadingHistory ? <p>Loading…</p> : null}
        {!loadingHistory && !(newsletterHistory || []).length ? (
          <p className="stat-note">No history yet.</p>
        ) : null}
        <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
          {(newsletterHistory || []).slice(0, 20).map((item, idx) => (
            <li
              key={item.id || idx}
              style={{ padding: '8px 0', borderBottom: '1px solid var(--color-line)' }}
            >
              <strong>{item.subject || '—'}</strong>
              <span className="stat-note" style={{ display: 'block' }}>
                {item.createdAt ? new Date(item.createdAt).toLocaleString() : ''} ·{' '}
                {item.recipientCount ?? item.count ?? ''} recipients
              </span>
            </li>
          ))}
        </ul>
      </div>
    </>
  );

  const renderUsers = () => {
    const editableAccountTypes = isSuperAdmin(user)
      ? ACCOUNT_TYPES
      : ACCOUNT_TYPES.filter((t) => !['admin', 'super_admin'].includes(t));
    return (
      <>
        <header className="admin-header">
          <h1>Users</h1>
          <p>Search, filter, and manage accounts</p>
        </header>
        <div className="admin-toolbar" style={{ display: 'flex', gap: 12, flexWrap: 'wrap', marginBottom: 16 }}>
          <div style={{ position: 'relative', flex: '1 1 220px' }}>
            <LuSearch style={{ position: 'absolute', left: 12, top: 14, opacity: 0.5 }} />
            <input
              type="search"
              placeholder="Search name, email, username"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              style={{ width: '100%', padding: '12px 12px 12px 36px', borderRadius: 12, border: '2px solid var(--color-line)' }}
            />
          </div>
          <select className="table-select" value={userTypeFilter} onChange={(e) => setUserTypeFilter(e.target.value)}>
            <option value="all">All types</option>
            {ACCOUNT_TYPES.map((t) => (
              <option key={t} value={t}>{formatRoleLabel(t)}</option>
            ))}
          </select>
          <select className="table-select" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="all">All statuses</option>
            <option value="active">Active</option>
            <option value="suspended">Suspended</option>
          </select>
        </div>
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>User</th>
                <th>Account type</th>
                <th>Role</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {(data || []).map((u) => {
                const displayName = u.fullName || u.name || '—';
                const initial = (displayName !== '—' ? displayName : u.username || '?').slice(0, 1).toUpperCase();
                return (
                  <tr key={u.id}>
                    <td>
                      <div className="user-cell">
                        <div className="user-avatar-sm">{initial}</div>
                        <div>
                          <div className="user-name-cell">{displayName}</div>
                          <div style={{ fontSize: '0.8rem', color: 'var(--color-muted)' }}>@{u.username || '—'} · {u.email}</div>
                        </div>
                      </div>
                    </td>
                    <td>
                      <select
                        className="admin-role-select"
                        value={u.userType || 'creative'}
                        disabled={updatingRolesUserId === u.id || (!isSuperAdmin(user) && targetHasAdminAccess(u))}
                        onChange={(e) => patchUserRoles(u.id, { userType: e.target.value })}
                      >
                        {editableAccountTypes.map((t) => (
                          <option key={t} value={t}>{formatRoleLabel(t)}</option>
                        ))}
                      </select>
                    </td>
                    <td>
                      <select
                        className="admin-role-select"
                        value={u.role || 'user'}
                        disabled={updatingRolesUserId === u.id || (!isSuperAdmin(user) && targetHasAdminAccess(u))}
                        onChange={(e) => patchUserRoles(u.id, { role: e.target.value })}
                      >
                        {PLATFORM_ROLES.map((r) => (
                          <option key={r} value={r}>{formatRoleLabel(r)}</option>
                        ))}
                      </select>
                    </td>
                    <td>
                      <span className={`status-pill ${u.status === 'suspended' ? 'suspended' : 'active'}`}>
                        {u.status || 'active'}
                      </span>
                    </td>
                    <td>
                      <div className="actions-cell">
                        <button type="button" className="icon-action-btn" title="Edit profile" onClick={() => setEditingProfileUserId(u.id)}>
                          <LuPencil />
                        </button>
                        {u.status === 'suspended' ? (
                          <button type="button" className="icon-action-btn" title="Activate" onClick={() => activateUser(u.id)}>
                            <LuCircleCheck />
                          </button>
                        ) : (
                          <button type="button" className="icon-action-btn" title="Suspend" onClick={() => suspendUser(u.id)}>
                            <LuShieldAlert />
                          </button>
                        )}
                        <button type="button" className="icon-action-btn delete" title="Delete" onClick={() => deleteUser(u.id)}>
                          <LuTrash2 />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          <div className="admin-table-pagination">
            <button type="button" className="admin-pagination-btn" disabled={usersPage <= 1} onClick={() => setUsersPage((p) => p - 1)}>Prev</button>
            <span className="admin-pagination-info">Page {usersPage} of {usersPagination.totalPages} · {usersPagination.totalCount} users</span>
            <button type="button" className="admin-pagination-btn" disabled={usersPage >= usersPagination.totalPages} onClick={() => setUsersPage((p) => p + 1)}>Next</button>
          </div>
        </div>
      </>
    );
  };

  if (loading && !stats) {
    return (
      <div className="admin-dashboard-layout">
        <AdminDashboardSkeleton />
      </div>
    );
  }

  return (
    <div className="admin-dashboard-layout">
      <nav className="admin-top-nav">
        <div className="admin-nav-brand">
          <div className="admin-brand-mark">
            <img src="/Logo.png" alt="KRE8" className="admin-brand-logo-img" />
          </div>
          <div className="admin-nav-brand-text">
            <span className="logo-text">KRE8</span>
            <span className="admin-badge">Admin</span>
          </div>
        </div>
        <div className="admin-nav-actions">
          <button type="button" className="admin-menu-trigger" onClick={() => setMenuOpen((o) => !o)} aria-label="Menu">
            <LuMenu />
          </button>
          {menuOpen ? (
            <div className="admin-dropdown-menu">
              <button type="button" className={'dropdown-item' + (activeTab === 'overview' ? ' active' : '')} onClick={() => { setActiveTab('overview'); setMenuOpen(false); }}>
                <LuLayoutDashboard className="dropdown-icon" /><span>Overview</span>
              </button>
              <button type="button" className={'dropdown-item' + (activeTab === 'users' ? ' active' : '')} onClick={() => { setActiveTab('users'); setMenuOpen(false); }}>
                <LuUsers className="dropdown-icon" /><span>Users</span>
              </button>
              <button type="button" className={'dropdown-item' + (activeTab === 'newsletter' ? ' active' : '')} onClick={() => { setActiveTab('newsletter'); setMenuOpen(false); }}>
                <LuMail className="dropdown-icon" /><span>Newsletter</span>
              </button>
              <button type="button" className={'dropdown-item' + (activeTab === 'drops-sales' ? ' active' : '')} onClick={() => { setActiveTab('drops-sales'); setMenuOpen(false); }}>
                <LuPackage className="dropdown-icon" /><span>Drop sales</span>
              </button>
              <button type="button" className={'dropdown-item' + (activeTab === 'moderation' ? ' active' : '')} onClick={() => { setActiveTab('moderation'); setMenuOpen(false); }}>
                <LuFlag className="dropdown-icon" /><span>Moderation</span>
              </button>
              <div className="dropdown-divider" />
              <button type="button" className="dropdown-item dropdown-signout" onClick={handleSignOut}>
                <LuLogOut className="dropdown-icon" /><span>Sign Out</span>
              </button>
            </div>
          ) : null}
        </div>
      </nav>

      <main className="admin-main">
        {activeTab === 'overview' && renderOverview()}
        {activeTab === 'users' && renderUsers()}
        {activeTab === 'newsletter' && renderNewsletter()}
        {activeTab === 'drops-sales' && <AdminDropSales />}
        {activeTab === 'moderation' && (
          <>
            <header className="admin-header">
              <h1>Moderation</h1>
              <p>Open reports</p>
            </header>
            <ul style={{ listStyle: 'none', padding: 0 }}>
              {(data || []).map((r) => (
                <li key={r.id} style={{ padding: '10px 0', borderBottom: '1px solid var(--color-line)' }}>
                  <strong>{r.reason || r.type || 'Report'}</strong>
                  <span className="stat-note" style={{ display: 'block' }}>
                    {r.status || 'pending'} · {r.createdAt ? new Date(r.createdAt).toLocaleString() : ''}
                  </span>
                </li>
              ))}
              {!(data || []).length ? <p className="stat-note">No open reports.</p> : null}
            </ul>
          </>
        )}
      </main>

      {editingUser ? (
        <EditProfileModal
          user={editingUser}
          onClose={() => setEditingProfileUserId(null)}
          onUpdateProfile={adminUpdateProfile}
        />
      ) : null}
    </div>
  );
};

export default AdminDashboard;
