import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useUser } from '../context/UserContext';
import { buildApiUrl } from '../utils/api';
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
  LuTrash2
} from 'react-icons/lu';
import './AdminDashboard.css';

const AdminDashboard = () => {
  const navigate = useNavigate();
  const { user, isAuthenticated, logout } = useUser();
  const [activeTab, setActiveTab] = useState('overview');
  const [stats, setStats] = useState(null);
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  // Redirect if not authenticated or not admin
  useEffect(() => {
    if (!isAuthenticated || !user || !['admin', 'super_admin'].includes(user.userType)) {
      navigate('/admin/login');
    } else {
      setSearchQuery(''); // Clear search when switching tabs
      fetchDashboardData();
    }
  }, [isAuthenticated, user, navigate, activeTab]);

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

      // Fetch specific tab data
      if (activeTab === 'users') {
        const res = await fetch(buildApiUrl('/admin/users'), {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        const json = await res.json();
        if (json.success) setData(json.users);
      } else if (activeTab === 'gigs') {
        const res = await fetch(buildApiUrl('/admin/gigs'), {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        const json = await res.json();
        if (json.success) setData(json.gigs);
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

  const handleSignOut = () => {
    logout();
    navigate('/admin/login');
  };

  const filteredData = data.filter(item => {
    const search = searchQuery.toLowerCase();
    if (activeTab === 'users') {
      return item.fullName?.toLowerCase().includes(search) || item.email?.toLowerCase().includes(search);
    }
    if (activeTab === 'gigs') {
      return item.title?.toLowerCase().includes(search) || item.companyName?.toLowerCase().includes(search);
    }
    if (activeTab === 'applications') {
      return item.gig?.title?.toLowerCase().includes(search) || item.applicant?.fullName?.toLowerCase().includes(search);
    }
    if (activeTab === 'moderation') {
      return item.reason?.toLowerCase().includes(search) || item.reporter?.fullName?.toLowerCase().includes(search);
    }
    return true;
  });

  if (!isAuthenticated || !user) return null;

  const renderOverview = () => (
    <>
      <header className="admin-header">
        <h1>Overview</h1>
        <p>Platform health at a glance</p>
      </header>

      {/* Stat Cards */}
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-icon-wrapper blue">
            <LuUsers />
          </div>
          <span className="stat-value">{stats?.totalUsers || 0}</span>
          <span className="stat-label">Total Users</span>
        </div>

        <div className="stat-card">
          <div className="stat-icon-wrapper green">
            <LuBriefcase />
          </div>
          <span className="stat-value">{stats?.activeGigs || 0}</span>
          <span className="stat-label">Active Gigs</span>
        </div>

        <div className="stat-card">
          <div className="stat-icon-wrapper purple">
            <LuFileText />
          </div>
          <span className="stat-value">{stats?.applications || 0}</span>
          <span className="stat-label">Applications</span>
        </div>

        <div className="stat-card">
          <div className="stat-icon-wrapper orange">
            <LuFlag />
          </div>
          <span className="stat-value">0</span>
          <span className="stat-label">Portfolio Items</span>
        </div>
      </div>

      {/* Detail Sections */}
      <div className="details-grid">
        <div className="detail-section">
          <h3>User Breakdown</h3>
          <div className="breakdown-list">
            <div className="breakdown-item">
              <div className="breakdown-info">
                <span className="breakdown-label">Freelancers</span>
                <span className="breakdown-value">{stats?.creators || 0}</span>
              </div>
              <div className="progress-bar-bg">
                <div 
                  className="progress-bar-fill" 
                  style={{ width: `${stats?.totalUsers > 0 ? (stats.creators / stats.totalUsers) * 100 : 0}%` }}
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
                  className="progress-bar-fill" 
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
              <span className="status-value">0</span>
              <span className="status-label">Pending</span>
            </div>
            <div className="status-icon-item">
              <div className="status-icon-circle accepted">
                <LuCircleCheck />
              </div>
              <span className="status-value">0</span>
              <span className="status-label">Accepted</span>
            </div>
            <div className="status-icon-item">
              <div className="status-icon-circle rejected">
                <LuCircleX />
              </div>
              <span className="status-value">0</span>
              <span className="status-label">Rejected</span>
            </div>
          </div>
        </div>
      </div>
    </>
  );

  const renderUsers = () => (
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
            <select className="table-select">
              <option value="all">All Roles</option>
              <option value="freelancer">Freelancers</option>
              <option value="company">Companies</option>
              <option value="admin">Admins</option>
            </select>
          </div>
        </div>

        <table className="admin-table">
          <thead>
            <tr>
              <th>Name</th>
              <th>Email</th>
              <th>Type</th>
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
                <td>{u.email}</td>
                <td>
                  <span className={`type-badge ${u.userType}`}>
                    {u.userType}
                  </span>
                </td>
                <td>
                  <span className={`status-pill ${u.status || 'active'}`}>
                    {u.status || 'active'}
                  </span>
                </td>
                <td>{new Date(u.createdAt).toLocaleDateString()}</td>
                <td className="actions-cell">
                  <button className="icon-action-btn" title="Suspend User">
                    <LuShieldAlert />
                  </button>
                  <button className="icon-action-btn delete" title="Delete User">
                    <LuTrash2 />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );

  const renderGigs = () => (
    <>
      <header className="admin-header">
        <h1>Gigs</h1>
        <p>Review and moderate marketplace listings</p>
      </header>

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
        </div>

        <table className="admin-table">
          <thead>
            <tr>
              <th>Title</th>
              <th>Company</th>
              <th>Category</th>
              <th>Budget</th>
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
                <td>₦{gig.budget?.toLocaleString()}</td>
                <td>
                  <span className={`status-pill ${gig.status}`}>
                    {gig.status}
                  </span>
                </td>
                <td className="actions-cell">
                  <button className="icon-action-btn" title="Edit Gig">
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

  return (
    <div className="admin-dashboard-layout">
      {/* Sidebar */}
      <aside className="admin-sidebar">
        <div className="admin-sidebar-logo">
          <img src="/Logo.png" alt="KRE8 Logo" className="admin-logo-img" />
          <span className="logo-text">KRE8</span>
          <span className="admin-badge">Admin</span>
        </div>

        <nav className="admin-sidebar-nav">
          <button 
            onClick={() => setActiveTab('overview')} 
            className={`nav-item ${activeTab === 'overview' ? 'active' : ''}`}
          >
            <LuLayoutDashboard className="nav-icon" />
            <span>Overview</span>
          </button>
          <button 
            onClick={() => setActiveTab('users')} 
            className={`nav-item ${activeTab === 'users' ? 'active' : ''}`}
          >
            <LuUsers className="nav-icon" />
            <span>Users</span>
          </button>
          <button 
            onClick={() => setActiveTab('gigs')} 
            className={`nav-item ${activeTab === 'gigs' ? 'active' : ''}`}
          >
            <LuBriefcase className="nav-icon" />
            <span>Gigs</span>
          </button>
          <button 
            onClick={() => setActiveTab('applications')} 
            className={`nav-item ${activeTab === 'applications' ? 'active' : ''}`}
          >
            <LuFileText className="nav-icon" />
            <span>Applications</span>
          </button>
          <button 
            onClick={() => setActiveTab('moderation')} 
            className={`nav-item ${activeTab === 'moderation' ? 'active' : ''}`}
          >
            <LuFlag className="nav-icon" />
            <span>Moderation</span>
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
          </>
        )}
      </main>
    </div>
  );
};

export default AdminDashboard;
