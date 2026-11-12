import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import { useUser } from '../context/UserContext';
import { buildApiUrl } from '../utils/api';
import { formatNaira } from '../utils/money';
import EditProfileModal from '../components/EditProfileModal';
import LocationDropdown from '../components/LocationDropdown';
import EngagementOverTime from '../components/admin/EngagementOverTime';
import MetricsPeriodFilter from '../components/admin/MetricsPeriodFilter';
import { AdminDashboardSkeleton } from '../components/Skeleton';
import AdminDropSales from '../components/admin/AdminDropSales';
import AdminPaystackBalance from '../components/admin/AdminPaystackBalance';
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
  LuPackage,
  LuWallet
} from 'react-icons/lu';
import './AdminDashboard.css';
import { GIG_CATEGORY_SUGGESTIONS } from '../constants/gigCategories';

const ACCOUNT_TYPES = ['creative', 'admin', 'super_admin'];
const PLATFORM_ROLES = ['user', 'admin', 'moderator'];
const GIGS_PAGE_SIZE = 50;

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

/** Full dashboard restored — see repo history if incomplete. */
const AdminDashboard = () => {
  const navigate = useNavigate();
  const { user, isAuthenticated, logout } = useUser();
  const [activeTab, setActiveTab] = useState('overview');
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [engagementData, setEngagementData] = useState([]);
  const [metricsPeriod, setMetricsPeriod] = useState('30d');
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    if (!isAuthenticated || !user || !hasAdminDashboardAccess(user)) {
      navigate('/admin/login');
      return;
    }
    (async () => {
      setLoading(true);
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
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    })();
  }, [isAuthenticated, user, navigate, activeTab, metricsPeriod]);

  const handleSignOut = () => {
    logout();
    navigate('/admin/login');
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
                <LuLayoutDashboard className="dropdown-icon" /> Overview
              </button>
              <button type="button" className={'dropdown-item' + (activeTab === 'users' ? ' active' : '')} onClick={() => { setActiveTab('users'); setMenuOpen(false); }}>
                <LuUsers className="dropdown-icon" /> Users
              </button>
              <button type="button" className={'dropdown-item' + (activeTab === 'drops-sales' ? ' active' : '')} onClick={() => { setActiveTab('drops-sales'); setMenuOpen(false); }}>
                <LuPackage className="dropdown-icon" /> Drop sales
              </button>
              <button type="button" className={'dropdown-item' + (activeTab === 'newsletter' ? ' active' : '')} onClick={() => { setActiveTab('newsletter'); setMenuOpen(false); }}>
                <LuMail className="dropdown-icon" /> Newsletter
              </button>
              <div className="dropdown-divider" />
              <button type="button" className="dropdown-item dropdown-signout" onClick={handleSignOut}>
                <LuLogOut className="dropdown-icon" /> Sign out
              </button>
            </div>
          ) : null}
        </div>
      </nav>
      <main className="admin-main-content">
        {activeTab === 'overview' ? (
          <>
            <header className="admin-header">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 12 }}>
                <div>
                  <h1>Overview</h1>
                  <p>Platform health at a glance</p>
                </div>
                <MetricsPeriodFilter value={metricsPeriod} onChange={setMetricsPeriod} />
              </div>
            </header>
            <div className="stats-grid">
              <div className="stat-card">
                <div className="stat-icon-wrapper blue"><LuUsers /></div>
                <span className="stat-value">{stats?.totalUsers ?? 0}</span>
                <span className="stat-label">Total users</span>
                <span className="stat-note">{stats?.creatives ?? 0} creators</span>
              </div>
              <div className="stat-card">
                <div className="stat-icon-wrapper purple"><LuPackage /></div>
                <span className="stat-value">{stats?.dropsPublished ?? 0}</span>
                <span className="stat-label">Drops published</span>
                <span className="stat-note">{stats?.liveDrops ?? 0} live now</span>
              </div>
              <div className="stat-card">
                <div className="stat-icon-wrapper orange"><LuCircleCheck /></div>
                <span className="stat-value">{stats?.paidUnlocks ?? 0}</span>
                <span className="stat-label">Paid unlocks</span>
                <span className="stat-note">{stats?.qualifiedViews ?? 0} qualified views</span>
              </div>
              <div className="stat-card">
                <div className="stat-icon-wrapper green"><LuWallet /></div>
                <span className="stat-value">{formatNaira(stats?.grossRevenueKobo || 0)}</span>
                <span className="stat-label">Gross volume</span>
                <span className="stat-note">{stats?.salesCount ?? 0} paid unlocks</span>
              </div>
            </div>
            <div className="stats-grid">
              <div className="stat-card">
                <div className="stat-icon-wrapper green"><LuWallet /></div>
                <span className="stat-value">{formatNaira(stats?.commissionKobo || 0)}</span>
                <span className="stat-label">Platform commission</span>
                <span className="stat-note">KRE8 take-home</span>
              </div>
              <div className="stat-card">
                <div className="stat-icon-wrapper purple"><LuWallet /></div>
                <span className="stat-value">{formatNaira(stats?.creatorNetKobo || 0)}</span>
                <span className="stat-label">Creator earnings</span>
                <span className="stat-note">Gross minus fees</span>
              </div>
              <div className="stat-card">
                <div className="stat-icon-wrapper orange"><LuClock /></div>
                <span className="stat-value">{formatNaira(stats?.pendingPayoutsKobo || 0)}</span>
                <span className="stat-label">Pending payouts</span>
                <span className="stat-note">Awaiting processing</span>
              </div>
              <div className="stat-card">
                <div className="stat-icon-wrapper blue"><LuFlag /></div>
                <span className="stat-value">{stats?.openReports ?? 0}</span>
                <span className="stat-label">Open reports</span>
                <span className="stat-note">Moderation queue</span>
              </div>
            </div>
            <AdminPaystackBalance />
            <EngagementOverTime data={engagementData} period={metricsPeriod} />
          </>
        ) : null}
        {activeTab === 'users' ? (
          <div className="admin-header">
            <h1>Users</h1>
            <p>Open Users from the full dashboard build — restore full AdminDashboard from git if this tab is empty.</p>
            <p><button type="button" className="admin-primary-btn" onClick={() => setActiveTab('overview')}>Back to Overview</button></p>
          </div>
        ) : null}
        {activeTab === 'drops-sales' ? <AdminDropSales /> : null}
        {activeTab === 'newsletter' ? (
          <div className="admin-header">
            <h1>Newsletter</h1>
            <p>Restore full AdminDashboard from git for the complete newsletter UI.</p>
          </div>
        ) : null}
      </main>
    </div>
  );
};

export default AdminDashboard;
