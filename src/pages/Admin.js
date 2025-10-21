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
    console.log('Admin component - isAuthenticated:', isAuthenticated);
    console.log('Admin component - user:', user);
    console.log('Admin component - user role:', user?.role);
    
    if (!isAuthenticated) {
      console.log('Not authenticated, redirecting to login');
      navigate('/login');
      return;
    }

    if (!user || user.role !== 'admin') {
      console.log('User is not admin, redirecting to home');
      toast.error('Access denied. Admin privileges required.');
      navigate('/');
      return;
    }

    console.log('Admin access granted, loading admin panel');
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
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                console.log('Switching to tab:', tab.id);
                setActiveTab(tab.id);
              }}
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
  const [selectedUser, setSelectedUser] = useState(null);
  const [showUserModal, setShowUserModal] = useState(false);
  const [loadingUserDetails, setLoadingUserDetails] = useState(false);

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

  const fetchUserDetails = async (userId) => {
    try {
      setLoadingUserDetails(true);
      const token = localStorage.getItem('kre8_token');
      const response = await fetch(buildApiUrl(`/admin/users/${userId}`), {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (response.ok) {
        const data = await response.json();
        setSelectedUser(data.user);
        setShowUserModal(true);
      } else {
        toast.error('Failed to fetch user details');
      }
    } catch (error) {
      console.error('Error fetching user details:', error);
      toast.error('Failed to fetch user details');
    } finally {
      setLoadingUserDetails(false);
    }
  };

  const handleUserAction = async (userId, action) => {
    try {
      const token = localStorage.getItem('kre8_token');
      let response;
      
      if (action === 'delete') {
        response = await fetch(buildApiUrl(`/admin/users/${userId}`), {
          method: 'DELETE',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          }
        });
      } else {
        const body = action === 'suspend' ? { reason: 'Admin action' } : {};
        response = await fetch(buildApiUrl(`/admin/users/${userId}/${action}`), {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify(body)
        });
      }

      if (response.ok) {
        toast.success(`User ${action} successful`);
        fetchUsers(); // Refresh users list
      } else {
        const errorData = await response.json();
        toast.error(errorData.message || `Failed to ${action} user`);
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
                      onClick={() => fetchUserDetails(user.id)}
                      disabled={loadingUserDetails}
                    >
                      {loadingUserDetails ? 'Loading...' : 'View'}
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

      {/* User Details Modal */}
      {showUserModal && selectedUser && (
        <div className="modal-overlay" onClick={() => setShowUserModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>User Details</h3>
              <button 
                className="modal-close"
                onClick={() => setShowUserModal(false)}
              >
                ×
              </button>
            </div>
            <div className="modal-body">
              <div className="user-detail-section">
                <h4>Basic Information</h4>
                <div className="detail-grid">
                  <div className="detail-item">
                    <label>Full Name:</label>
                    <span>{selectedUser.fullName}</span>
                  </div>
                  <div className="detail-item">
                    <label>Email:</label>
                    <span>{selectedUser.email}</span>
                  </div>
                  <div className="detail-item">
                    <label>Username:</label>
                    <span>{selectedUser.username || 'N/A'}</span>
                  </div>
                  <div className="detail-item">
                    <label>Phone:</label>
                    <span>{selectedUser.phoneNumber || 'N/A'}</span>
                  </div>
                  <div className="detail-item">
                    <label>User Type:</label>
                    <span className={`role-badge ${selectedUser.userType}`}>
                      {selectedUser.userType}
                    </span>
                  </div>
                  <div className="detail-item">
                    <label>Status:</label>
                    <span className={`status-badge ${selectedUser.status || 'active'}`}>
                      {selectedUser.status || 'active'}
                    </span>
                  </div>
                  <div className="detail-item">
                    <label>Role:</label>
                    <span className={`role-badge ${selectedUser.role || 'user'}`}>
                      {selectedUser.role || 'user'}
                    </span>
                  </div>
                  <div className="detail-item">
                    <label>Joined:</label>
                    <span>{new Date(selectedUser.createdAt).toLocaleDateString()}</span>
                  </div>
                  {selectedUser.primarySkill && (
                    <div className="detail-item">
                      <label>Primary Skill:</label>
                      <span>{selectedUser.primarySkill}</span>
                    </div>
                  )}
                  {selectedUser.secondarySkill && (
                    <div className="detail-item">
                      <label>Secondary Skill:</label>
                      <span>{selectedUser.secondarySkill}</span>
                    </div>
                  )}
                  {selectedUser.hourlyRate && (
                    <div className="detail-item">
                      <label>Hourly Rate:</label>
                      <span>${selectedUser.hourlyRate}</span>
                    </div>
                  )}
                  {selectedUser.availability && (
                    <div className="detail-item">
                      <label>Availability:</label>
                      <span>{selectedUser.availability}</span>
                    </div>
                  )}
                </div>
              </div>
              
              {selectedUser._count && (
                <div className="user-detail-section">
                  <h4>Activity Statistics</h4>
                  <div className="detail-grid">
                    <div className="detail-item">
                      <label>Gigs Created:</label>
                      <span>{selectedUser._count.gigs || 0}</span>
                    </div>
                    <div className="detail-item">
                      <label>Applications:</label>
                      <span>{selectedUser._count.applications || 0}</span>
                    </div>
                    <div className="detail-item">
                      <label>Saved Gigs:</label>
                      <span>{selectedUser._count.savedGigs || 0}</span>
                    </div>
                  </div>
                </div>
              )}
              
              {selectedUser.bio && (
                <div className="user-detail-section">
                  <h4>Bio</h4>
                  <p>{selectedUser.bio}</p>
                </div>
              )}
              
              {selectedUser.location && (
                <div className="user-detail-section">
                  <h4>Location</h4>
                  <p>{selectedUser.location}</p>
                </div>
              )}
              
              {(selectedUser.instagram || selectedUser.twitter || selectedUser.portfolio) && (
                <div className="user-detail-section">
                  <h4>Social Links</h4>
                  <div className="social-links">
                    {selectedUser.instagram && (
                      <div className="social-link">
                        <label>Instagram:</label>
                        <a href={selectedUser.instagram} target="_blank" rel="noopener noreferrer">
                          {selectedUser.instagram}
                        </a>
                      </div>
                    )}
                    {selectedUser.twitter && (
                      <div className="social-link">
                        <label>Twitter:</label>
                        <a href={selectedUser.twitter} target="_blank" rel="noopener noreferrer">
                          {selectedUser.twitter}
                        </a>
                      </div>
                    )}
                    {selectedUser.portfolio && (
                      <div className="social-link">
                        <label>Portfolio:</label>
                        <a href={selectedUser.portfolio} target="_blank" rel="noopener noreferrer">
                          {selectedUser.portfolio}
                        </a>
                      </div>
                    )}
                  </div>
                </div>
              )}
              
              {selectedUser.suspensionReason && (
                <div className="user-detail-section">
                  <h4>Suspension Reason</h4>
                  <p className="suspension-reason">{selectedUser.suspensionReason}</p>
                </div>
              )}
            </div>
            <div className="modal-footer">
              <button 
                className="btn-secondary"
                onClick={() => setShowUserModal(false)}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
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
                    <p className="creator-name">{gig.createdBy.fullName}</p>
                    <p className="creator-email">{gig.createdBy.email}</p>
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

const ContentManagement = () => {
  const [contentStats, setContentStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchContentStats();
  }, []);

  const fetchContentStats = async () => {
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
        setContentStats(data.stats);
      }
    } catch (error) {
      console.error('Error fetching content stats:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="loading-state">
        <div className="spinner"></div>
        <p>Loading content management...</p>
      </div>
    );
  }

  return (
    <div className="content-management">
      <div className="section-header">
        <h2>Content & Community Management</h2>
        <p>Oversee content and communication on the platform</p>
      </div>

      {/* Content Overview */}
      <div className="content-overview">
        <div className="content-stats-grid">
          <div className="content-stat-card">
            <div className="stat-icon">💼</div>
            <div className="stat-content">
              <h3>Total Gigs</h3>
              <p className="stat-number">{contentStats?.totalGigs || 0}</p>
              <div className="stat-breakdown">
                <span>Active: {contentStats?.activeGigs || 0}</span>
                <span>Completed: {contentStats?.completedGigs || 0}</span>
              </div>
            </div>
          </div>

          <div className="content-stat-card">
            <div className="stat-icon">⚠️</div>
            <div className="stat-content">
              <h3>Flagged Content</h3>
              <p className="stat-number">{contentStats?.flaggedContent || 0}</p>
              <div className="stat-breakdown">
                <span>Needs Review</span>
              </div>
            </div>
          </div>

          <div className="content-stat-card">
            <div className="stat-icon">📝</div>
            <div className="stat-content">
              <h3>Reports</h3>
              <p className="stat-number">{contentStats?.newReports || 0}</p>
              <div className="stat-breakdown">
                <span>New Today</span>
              </div>
            </div>
          </div>

          <div className="content-stat-card">
            <div className="stat-icon">👥</div>
            <div className="stat-content">
              <h3>Pending Verifications</h3>
              <p className="stat-number">{contentStats?.pendingVerifications || 0}</p>
              <div className="stat-breakdown">
                <span>Awaiting Approval</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Content Actions */}
      <div className="content-actions">
        <h3>Quick Actions</h3>
        <div className="action-buttons-grid">
          <button className="action-btn primary">
            <span className="btn-icon">🔍</span>
            <span className="btn-text">Review Flagged Content</span>
          </button>
          <button className="action-btn secondary">
            <span className="btn-icon">✅</span>
            <span className="btn-text">Approve Pending Users</span>
          </button>
          <button className="action-btn warning">
            <span className="btn-icon">📊</span>
            <span className="btn-text">Content Analytics</span>
          </button>
          <button className="action-btn info">
            <span className="btn-icon">📢</span>
            <span className="btn-text">Platform Announcements</span>
          </button>
        </div>
      </div>

      {/* Content Guidelines */}
      <div className="content-guidelines">
        <h3>Content Guidelines</h3>
        <div className="guidelines-list">
          <div className="guideline-item">
            <div className="guideline-icon">✅</div>
            <div className="guideline-content">
              <h4>Allowed Content</h4>
              <ul>
                <li>Professional service offerings</li>
                <li>Creative portfolio work</li>
                <li>Educational content</li>
                <li>Business-related discussions</li>
              </ul>
            </div>
          </div>
          <div className="guideline-item">
            <div className="guideline-icon">❌</div>
            <div className="guideline-content">
              <h4>Prohibited Content</h4>
              <ul>
                <li>Spam or misleading information</li>
                <li>Inappropriate or offensive content</li>
                <li>Copyright violations</li>
                <li>Fraudulent activities</li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

const AnalyticsInsights = () => {
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchAnalytics();
  }, []);

  const fetchAnalytics = async () => {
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
        setAnalytics(data.stats);
      }
    } catch (error) {
      console.error('Error fetching analytics:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="loading-state">
        <div className="spinner"></div>
        <p>Loading analytics...</p>
      </div>
    );
  }

  return (
    <div className="analytics-insights">
      <div className="section-header">
        <h2>Analytics & Insights</h2>
        <p>Platform performance and growth metrics</p>
      </div>

      {/* Key Metrics */}
      <div className="analytics-grid">
        <div className="metric-card">
          <div className="metric-icon">👥</div>
          <div className="metric-content">
            <h3>User Growth</h3>
            <div className="metric-value">+{analytics?.growthRate || 0}%</div>
            <div className="metric-details">
              <span>This week: +{analytics?.weeklyGrowth || 0}</span>
              <span>This month: +{analytics?.monthlyGrowth || 0}</span>
            </div>
          </div>
        </div>

        <div className="metric-card">
          <div className="metric-icon">💼</div>
          <div className="metric-content">
            <h3>Gig Performance</h3>
            <div className="metric-value">{analytics?.totalGigs || 0}</div>
            <div className="metric-details">
              <span>Active: {analytics?.activeGigs || 0}</span>
              <span>Completed: {analytics?.completedGigs || 0}</span>
            </div>
          </div>
        </div>

        <div className="metric-card">
          <div className="metric-icon">💰</div>
          <div className="metric-content">
            <h3>Revenue</h3>
            <div className="metric-value">${analytics?.totalRevenue || 0}</div>
            <div className="metric-details">
              <span>Commission: ${analytics?.commission || 0}</span>
              <span>Withdrawals: ${analytics?.withdrawals || 0}</span>
            </div>
          </div>
        </div>

        <div className="metric-card">
          <div className="metric-icon">⚠️</div>
          <div className="metric-content">
            <h3>Moderation</h3>
            <div className="metric-value">{analytics?.flaggedContent || 0}</div>
            <div className="metric-details">
              <span>Flagged: {analytics?.flaggedContent || 0}</span>
              <span>Reports: {analytics?.newReports || 0}</span>
            </div>
          </div>
        </div>
      </div>

      {/* User Distribution */}
      <div className="analytics-section">
        <h3>User Distribution</h3>
        <div className="distribution-chart">
          <div className="chart-item">
            <div className="chart-label">Professionals</div>
            <div className="chart-bar">
              <div 
                className="chart-fill professional"
                style={{ width: `${analytics ? (analytics.creators / analytics.totalUsers) * 100 : 0}%` }}
              ></div>
            </div>
            <div className="chart-value">{analytics?.creators || 0}</div>
          </div>
          <div className="chart-item">
            <div className="chart-label">Entrepreneurs</div>
            <div className="chart-bar">
              <div 
                className="chart-fill entrepreneur"
                style={{ width: `${analytics ? (analytics.clients / analytics.totalUsers) * 100 : 0}%` }}
              ></div>
            </div>
            <div className="chart-value">{analytics?.clients || 0}</div>
          </div>
          <div className="chart-item">
            <div className="chart-label">Admins</div>
            <div className="chart-bar">
              <div 
                className="chart-fill admin"
                style={{ width: `${analytics ? (analytics.admins / analytics.totalUsers) * 100 : 0}%` }}
              ></div>
            </div>
            <div className="chart-value">{analytics?.admins || 0}</div>
          </div>
        </div>
      </div>

      {/* Recent Activity */}
      <div className="analytics-section">
        <h3>Recent Activity</h3>
        <div className="activity-timeline">
          {analytics?.recentActivity?.map((activity, index) => (
            <div key={index} className="timeline-item">
              <div className="timeline-icon">{activity.icon}</div>
              <div className="timeline-content">
                <p>{activity.description}</p>
                <span className="timeline-time">{activity.time}</span>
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
