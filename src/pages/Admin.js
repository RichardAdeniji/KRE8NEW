import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useUser } from '../context/UserContext';
import { buildApiUrl } from '../utils/api';
import { toast } from 'react-toastify';
import Navbar from '../components/Navbar';
import './Admin.css';

const Admin = () => {
  const navigate = useNavigate();
  const { user, isAuthenticated } = useUser();
  const [activeTab, setActiveTab] = useState('dashboard');
  const [loading, setLoading] = useState(true);
  const [adminStats, setAdminStats] = useState(null);

  // Check if user is admin
  useEffect(() => {
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }

    if (!user || user.role !== 'admin') {
      toast.error('Access denied. Admin privileges required.');
      navigate('/');
      return;
    }

    setLoading(false);
    fetchAdminStats();
  }, [user, isAuthenticated, navigate]);

  const fetchAdminStats = async () => {
    try {
      const token = localStorage.getItem('kre8_token');
      const response = await fetch(buildApiUrl('/admin/stats'), {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (response.ok) {
        const data = await response.json();
        setAdminStats(data.stats);
      }
    } catch (error) {
      console.error('Error fetching admin stats:', error);
    }
  };

  if (loading) {
    return (
      <div className="admin-page">
        <Navbar />
        <div className="loading-state">
          <div className="spinner"></div>
          <p>Loading admin panel...</p>
        </div>
      </div>
    );
  }

  const tabs = [
    { id: 'dashboard', label: 'Dashboard', icon: '📊' },
    { id: 'users', label: 'User Management', icon: '👥' },
    { id: 'gigs', label: 'Gig Management', icon: '💼' },
    { id: 'reports', label: 'Reports & Complaints', icon: '📢' },
    { id: 'content', label: 'Content Management', icon: '🧾' },
    { id: 'analytics', label: 'Analytics & Insights', icon: '📈' },
    { id: 'roles', label: 'Admin Roles', icon: '🛠️' }
  ];

  return (
    <div className="admin-page">
      <Navbar />
      
      <div className="admin-container">
        {/* Admin Header */}
        <div className="admin-header">
          <div className="admin-title-section">
            <h1 className="admin-title">
              Admin <span className="title-green">Panel</span>
            </h1>
            <p className="admin-subtitle">
              Manage platform operations and user activities
            </p>
          </div>
          <div className="admin-user-info">
            <div className="admin-avatar">
              {user?.fullName?.charAt(0)?.toUpperCase() || 'A'}
            </div>
            <div className="admin-user-details">
              <p className="admin-user-name">{user?.fullName || 'Admin User'}</p>
              <p className="admin-user-role">Super Admin</p>
            </div>
          </div>
        </div>

        {/* Admin Navigation Tabs */}
        <div className="admin-tabs">
          {tabs.map(tab => (
            <button
              key={tab.id}
              className={`admin-tab ${activeTab === tab.id ? 'active' : ''}`}
              onClick={() => setActiveTab(tab.id)}
            >
              <span className="tab-icon">{tab.icon}</span>
              <span className="tab-label">{tab.label}</span>
            </button>
          ))}
        </div>

        {/* Admin Content */}
        <div className="admin-content">
          {activeTab === 'dashboard' && <DashboardOverview stats={adminStats} />}
          {activeTab === 'users' && <UserManagement />}
          {activeTab === 'gigs' && <GigManagement />}
          {activeTab === 'reports' && <ReportsComplaints />}
          {activeTab === 'content' && <ContentManagement />}
          {activeTab === 'analytics' && <AnalyticsInsights />}
          {activeTab === 'roles' && <AdminRoles />}
        </div>
      </div>
    </div>
  );
};

// Dashboard Overview Component
const DashboardOverview = ({ stats }) => {
  return (
    <div className="dashboard-overview">
      <div className="dashboard-header">
        <h2>Dashboard Overview</h2>
        <p>Quick pulse on platform performance</p>
      </div>

      {/* Stats Cards */}
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-icon">👥</div>
          <div className="stat-content">
            <h3>Total Users</h3>
            <p className="stat-number">{stats?.totalUsers || 0}</p>
            <div className="stat-breakdown">
              <span>Creators: {stats?.creators || 0}</span>
              <span>Clients: {stats?.clients || 0}</span>
              <span>Admins: {stats?.admins || 0}</span>
            </div>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon">💼</div>
          <div className="stat-content">
            <h3>Total Gigs</h3>
            <p className="stat-number">{stats?.totalGigs || 0}</p>
            <div className="stat-breakdown">
              <span>Posted: {stats?.postedGigs || 0}</span>
              <span>Completed: {stats?.completedGigs || 0}</span>
              <span>Active: {stats?.activeGigs || 0}</span>
            </div>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon">💰</div>
          <div className="stat-content">
            <h3>Revenue</h3>
            <p className="stat-number">${stats?.totalRevenue || 0}</p>
            <div className="stat-breakdown">
              <span>Commission: ${stats?.commission || 0}</span>
              <span>Withdrawals: ${stats?.withdrawals || 0}</span>
            </div>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon">📈</div>
          <div className="stat-content">
            <h3>Growth</h3>
            <p className="stat-number">+{stats?.growthRate || 0}%</p>
            <div className="stat-breakdown">
              <span>This Week: +{stats?.weeklyGrowth || 0}</span>
              <span>This Month: +{stats?.monthlyGrowth || 0}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Quick Alerts */}
      <div className="dashboard-section">
        <h3>Quick Alerts</h3>
        <div className="alerts-grid">
          <div className="alert-card warning">
            <div className="alert-icon">⚠️</div>
            <div className="alert-content">
              <h4>Pending Verifications</h4>
              <p>{stats?.pendingVerifications || 0} users awaiting approval</p>
            </div>
          </div>
          <div className="alert-card danger">
            <div className="alert-icon">🚨</div>
            <div className="alert-content">
              <h4>Flagged Content</h4>
              <p>{stats?.flaggedContent || 0} items need review</p>
            </div>
          </div>
          <div className="alert-card info">
            <div className="alert-icon">📝</div>
            <div className="alert-content">
              <h4>New Reports</h4>
              <p>{stats?.newReports || 0} reports submitted today</p>
            </div>
          </div>
        </div>
      </div>

      {/* Recent Activity */}
      <div className="dashboard-section">
        <h3>Recent Activity</h3>
        <div className="activity-feed">
          {stats?.recentActivity?.map((activity, index) => (
            <div key={index} className="activity-item">
              <div className="activity-icon">{activity.icon}</div>
              <div className="activity-content">
                <p>{activity.description}</p>
                <span className="activity-time">{activity.time}</span>
              </div>
            </div>
          )) || (
            <div className="no-activity">
              <p>No recent activity to display</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

// User Management Component
const UserManagement = () => {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterRole, setFilterRole] = useState('all');
  const [filterStatus, setFilterStatus] = useState('all');

  useEffect(() => {
    fetchUsers();
  }, []);

  const fetchUsers = async () => {
    try {
      const token = localStorage.getItem('kre8_token');
      const response = await fetch(buildApiUrl('/admin/users'), {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (response.ok) {
        const data = await response.json();
        setUsers(data.users || []);
      }
    } catch (error) {
      console.error('Error fetching users:', error);
    } finally {
      setLoading(false);
    }
  };

  const filteredUsers = users.filter(user => {
    const matchesSearch = 
      user.fullName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      user.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
      user.username?.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesRole = filterRole === 'all' || user.userType === filterRole;
    const matchesStatus = filterStatus === 'all' || user.status === filterStatus;

    return matchesSearch && matchesRole && matchesStatus;
  });

  const handleUserAction = async (userId, action) => {
    try {
      const token = localStorage.getItem('kre8_token');
      const response = await fetch(buildApiUrl(`/admin/users/${userId}/${action}`), {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (response.ok) {
        toast.success(`User ${action} successful`);
        fetchUsers(); // Refresh users list
      } else {
        toast.error(`Failed to ${action} user`);
      }
    } catch (error) {
      console.error(`Error ${action}ing user:`, error);
      toast.error(`Failed to ${action} user`);
    }
  };

  if (loading) {
    return (
      <div className="loading-state">
        <div className="spinner"></div>
        <p>Loading users...</p>
      </div>
    );
  }

  return (
    <div className="user-management">
      <div className="section-header">
        <h2>User Management</h2>
        <p>Manage all registered users and their activities</p>
      </div>

      {/* Filters */}
      <div className="filters-section">
        <div className="search-box">
          <input
            type="text"
            placeholder="Search users by name, email, or username..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        <div className="filter-controls">
          <select value={filterRole} onChange={(e) => setFilterRole(e.target.value)}>
            <option value="all">All Roles</option>
            <option value="professional">Professionals</option>
            <option value="entrepreneur">Entrepreneurs</option>
            <option value="admin">Admins</option>
          </select>
          <select value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)}>
            <option value="all">All Status</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
            <option value="suspended">Suspended</option>
          </select>
        </div>
      </div>

      {/* Users Table */}
      <div className="users-table-container">
        <table className="users-table">
          <thead>
            <tr>
              <th>User</th>
              <th>Role</th>
              <th>Status</th>
              <th>Joined</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filteredUsers.map(user => (
              <tr key={user.id}>
                <td>
                  <div className="user-info">
                    <div className="user-avatar">
                      {user.fullName.charAt(0).toUpperCase()}
                    </div>
                    <div className="user-details">
                      <p className="user-name">{user.fullName}</p>
                      <p className="user-email">{user.email}</p>
                    </div>
                  </div>
                </td>
                <td>
                  <span className={`role-badge ${user.userType}`}>
                    {user.userType}
                  </span>
                </td>
                <td>
                  <span className={`status-badge ${user.status || 'active'}`}>
                    {user.status || 'active'}
                  </span>
                </td>
                <td>{new Date(user.createdAt).toLocaleDateString()}</td>
                <td>
                  <div className="action-buttons">
                    <button 
                      className="btn-view"
                      onClick={() => {/* View user details */}}
                    >
                      View
                    </button>
                    {user.status !== 'suspended' ? (
                      <button 
                        className="btn-warning"
                        onClick={() => handleUserAction(user.id, 'suspend')}
                      >
                        Suspend
                      </button>
                    ) : (
                      <button 
                        className="btn-success"
                        onClick={() => handleUserAction(user.id, 'activate')}
                      >
                        Activate
                      </button>
                    )}
                    <button 
                      className="btn-danger"
                      onClick={() => handleUserAction(user.id, 'delete')}
                    >
                      Delete
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="table-footer">
        <p>Showing {filteredUsers.length} of {users.length} users</p>
      </div>
    </div>
  );
};

// Gig Management Component
const GigManagement = () => {
  const [gigs, setGigs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState('all');
  const [filterCategory, setFilterCategory] = useState('all');

  useEffect(() => {
    fetchGigs();
  }, [filterStatus, filterCategory]);

  const fetchGigs = async () => {
    try {
      const token = localStorage.getItem('kre8_token');
      const params = new URLSearchParams();
      if (filterStatus !== 'all') params.append('status', filterStatus);
      if (filterCategory !== 'all') params.append('category', filterCategory);
      
      const response = await fetch(buildApiUrl(`/admin/gigs?${params}`), {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (response.ok) {
        const data = await response.json();
        setGigs(data.gigs || []);
      }
    } catch (error) {
      console.error('Error fetching gigs:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleGigStatusUpdate = async (gigId, newStatus, reason = '') => {
    try {
      const token = localStorage.getItem('kre8_token');
      const response = await fetch(buildApiUrl(`/admin/gigs/${gigId}`), {
        method: 'PATCH',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ status: newStatus, reason })
      });

      if (response.ok) {
        toast.success(`Gig ${newStatus} successfully`);
        fetchGigs(); // Refresh gigs list
      } else {
        toast.error(`Failed to update gig status`);
      }
    } catch (error) {
      console.error('Error updating gig:', error);
      toast.error('Failed to update gig status');
    }
  };

  if (loading) {
    return (
      <div className="loading-state">
        <div className="spinner"></div>
        <p>Loading gigs...</p>
      </div>
    );
  }

  return (
    <div className="gig-management">
      <div className="section-header">
        <h2>Gig Management</h2>
        <p>Oversee all posted and ongoing gigs</p>
      </div>

      {/* Filters */}
      <div className="filters-section">
        <div className="filter-controls">
          <select value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)}>
            <option value="all">All Status</option>
            <option value="active">Active</option>
            <option value="paused">Paused</option>
            <option value="completed">Completed</option>
            <option value="flagged">Flagged</option>
            <option value="removed">Removed</option>
          </select>
          <select value={filterCategory} onChange={(e) => setFilterCategory(e.target.value)}>
            <option value="all">All Categories</option>
            <option value="web-development">Web Development</option>
            <option value="mobile-development">Mobile Development</option>
            <option value="design">Design</option>
            <option value="writing">Writing</option>
            <option value="marketing">Marketing</option>
            <option value="other">Other</option>
          </select>
        </div>
      </div>

      {/* Gigs Table */}
      <div className="gigs-table-container">
        <table className="gigs-table">
          <thead>
            <tr>
              <th>Gig</th>
              <th>Creator</th>
              <th>Category</th>
              <th>Status</th>
              <th>Applications</th>
              <th>Posted</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {gigs.map(gig => (
              <tr key={gig.id}>
                <td>
                  <div className="gig-info">
                    <h4 className="gig-title">{gig.title}</h4>
                    <p className="gig-description">{gig.description.substring(0, 100)}...</p>
                    <p className="gig-price">${gig.price}</p>
                  </div>
                </td>
                <td>
                  <div className="creator-info">
                    <p className="creator-name">{gig.user.fullName}</p>
                    <p className="creator-email">{gig.user.email}</p>
                  </div>
                </td>
                <td>
                  <span className="category-badge">{gig.category}</span>
                </td>
                <td>
                  <span className={`status-badge ${gig.status}`}>
                    {gig.status}
                  </span>
                </td>
                <td>{gig._count.applications}</td>
                <td>{new Date(gig.createdAt).toLocaleDateString()}</td>
                <td>
                  <div className="action-buttons">
                    <button 
                      className="btn-view"
                      onClick={() => {/* View gig details */}}
                    >
                      View
                    </button>
                    {gig.status === 'active' && (
                      <button 
                        className="btn-warning"
                        onClick={() => handleGigStatusUpdate(gig.id, 'paused')}
                      >
                        Pause
                      </button>
                    )}
                    {gig.status === 'paused' && (
                      <button 
                        className="btn-success"
                        onClick={() => handleGigStatusUpdate(gig.id, 'active')}
                      >
                        Activate
                      </button>
                    )}
                    <button 
                      className="btn-danger"
                      onClick={() => handleGigStatusUpdate(gig.id, 'flagged', 'Admin flagged for review')}
                    >
                      Flag
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="table-footer">
        <p>Showing {gigs.length} gigs</p>
      </div>
    </div>
  );
};

// Reports & Complaints Component
const ReportsComplaints = () => {
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState('all');

  useEffect(() => {
    fetchReports();
  }, [filterStatus]);

  const fetchReports = async () => {
    try {
      const token = localStorage.getItem('kre8_token');
      const params = new URLSearchParams();
      if (filterStatus !== 'all') params.append('status', filterStatus);
      
      const response = await fetch(buildApiUrl(`/admin/reports?${params}`), {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (response.ok) {
        const data = await response.json();
        setReports(data.reports || []);
      }
    } catch (error) {
      console.error('Error fetching reports:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleReportStatusUpdate = async (reportId, newStatus, adminNotes = '') => {
    try {
      const token = localStorage.getItem('kre8_token');
      const response = await fetch(buildApiUrl(`/admin/reports/${reportId}`), {
        method: 'PATCH',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ status: newStatus, adminNotes })
      });

      if (response.ok) {
        toast.success(`Report ${newStatus} successfully`);
        fetchReports(); // Refresh reports list
      } else {
        toast.error(`Failed to update report status`);
      }
    } catch (error) {
      console.error('Error updating report:', error);
      toast.error('Failed to update report status');
    }
  };

  if (loading) {
    return (
      <div className="loading-state">
        <div className="spinner"></div>
        <p>Loading reports...</p>
      </div>
    );
  }

  return (
    <div className="reports-management">
      <div className="section-header">
        <h2>Reports & Complaints</h2>
        <p>Maintain community safety and trust</p>
      </div>

      {/* Filters */}
      <div className="filters-section">
        <div className="filter-controls">
          <select value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)}>
            <option value="all">All Status</option>
            <option value="pending">Pending</option>
            <option value="reviewed">Reviewed</option>
            <option value="resolved">Resolved</option>
            <option value="dismissed">Dismissed</option>
          </select>
        </div>
      </div>

      {/* Reports Table */}
      <div className="reports-table-container">
        <table className="reports-table">
          <thead>
            <tr>
              <th>Report</th>
              <th>Reporter</th>
              <th>Reported User</th>
              <th>Type</th>
              <th>Status</th>
              <th>Submitted</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {reports.map(report => (
              <tr key={report.id}>
                <td>
                  <div className="report-info">
                    <h4 className="report-reason">{report.reason}</h4>
                    <p className="report-description">{report.description}</p>
                  </div>
                </td>
                <td>
                  <div className="reporter-info">
                    <p className="reporter-name">{report.reporter.fullName}</p>
                    <p className="reporter-email">{report.reporter.email}</p>
                  </div>
                </td>
                <td>
                  {report.reportedUser ? (
                    <div className="reported-user-info">
                      <p className="reported-user-name">{report.reportedUser.fullName}</p>
                      <p className="reported-user-email">{report.reportedUser.email}</p>
                    </div>
                  ) : (
                    <span className="no-user">N/A</span>
                  )}
                </td>
                <td>
                  <span className="report-type-badge">{report.type}</span>
                </td>
                <td>
                  <span className={`status-badge ${report.status}`}>
                    {report.status}
                  </span>
                </td>
                <td>{new Date(report.createdAt).toLocaleDateString()}</td>
                <td>
                  <div className="action-buttons">
                    <button 
                      className="btn-view"
                      onClick={() => {/* View report details */}}
                    >
                      View
                    </button>
                    {report.status === 'pending' && (
                      <>
                        <button 
                          className="btn-success"
                          onClick={() => handleReportStatusUpdate(report.id, 'resolved', 'Report resolved by admin')}
                        >
                          Resolve
                        </button>
                        <button 
                          className="btn-warning"
                          onClick={() => handleReportStatusUpdate(report.id, 'dismissed', 'Report dismissed - no violation found')}
                        >
                          Dismiss
                        </button>
                      </>
                    )}
                    {report.status === 'resolved' && (
                      <button 
                        className="btn-info"
                        onClick={() => handleReportStatusUpdate(report.id, 'reviewed')}
                      >
                        Mark Reviewed
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="table-footer">
        <p>Showing {reports.length} reports</p>
      </div>
    </div>
  );
};

const ContentManagement = () => (
  <div className="section-placeholder">
    <h2>Content & Community Management</h2>
    <p>Oversee content and communication on the platform</p>
    <div className="placeholder-content">
      <p>Content management features coming soon...</p>
    </div>
  </div>
);

const AnalyticsInsights = () => (
  <div className="section-placeholder">
    <h2>Analytics & Insights</h2>
    <p>Understand performance and growth</p>
    <div className="placeholder-content">
      <p>Analytics and insights coming soon...</p>
    </div>
  </div>
);

const AdminRoles = () => (
  <div className="section-placeholder">
    <h2>Admin Roles & Collaboration</h2>
    <p>Manage admin users and permissions</p>
    <div className="placeholder-content">
      <p>Admin roles management coming soon...</p>
    </div>
  </div>
);

export default Admin;
