import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useUser } from '../context/UserContext';
import { buildApiUrl } from '../utils/api';
import { toast } from 'react-toastify';
import './Admin.css';

const Admin = () => {
  const [activeTab, setActiveTab] = useState('overview');
  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const { user, isAuthenticated, logout } = useUser();
  const navigate = useNavigate();

  useEffect(() => {
    if (!isAuthenticated || user?.role !== 'admin') {
      navigate('/admin/login');
      return;
    }

    fetchStats();
  }, [isAuthenticated, user, navigate]);

  const fetchStats = async () => {
    setIsLoading(true);
    try {
      const token = localStorage.getItem('kre8_token');
      const response = await fetch(buildApiUrl('/admin/stats'), {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      const data = await response.json();
      if (data.success) {
        setStats(data.stats);
      } else {
        toast.error(data.message || 'Failed to fetch stats');
      }
    } catch (error) {
      console.error('Error fetching admin stats:', error);
      toast.error('Network error. Failed to fetch statistics.');
    } finally {
      setIsLoading(false);
    }
  };

  const fetchUsers = async () => {
    setIsLoading(true);
    try {
      const token = localStorage.getItem('kre8_token');
      const response = await fetch(buildApiUrl('/admin/users'), {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      const data = await response.json();
      if (data.success) {
        setUsers(data.users);
      } else {
        toast.error(data.message || 'Failed to fetch users');
      }
    } catch (error) {
      console.error('Error fetching users:', error);
      toast.error('Network error. Failed to fetch users.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (activeTab === 'users') {
      fetchUsers();
    }
  }, [activeTab]);

  const handleLogout = () => {
    logout();
    navigate('/admin/login');
  };

  if (isLoading && !stats) {
    return (
      <div className="admin-page loading">
        <div className="loader"></div>
        <p>Loading Admin Dashboard...</p>
      </div>
    );
  }

  return (
    <div className="admin-page">
      <div className="admin-container">
        <header className="admin-header">
          <div className="admin-title-with-icon">
            <div className="admin-shield-icon">🛡️</div>
            <div className="admin-title-section">
              <h1 className="admin-title">KRE8 <span className="title-green">ADMIN</span></h1>
              <p className="admin-subtitle">Platform Management & Oversight</p>
            </div>
          </div>

          <div className="admin-user-info">
            <div className="admin-avatar">
              {user?.fullName?.charAt(0) || 'A'}
            </div>
            <div className="admin-user-details">
              <p className="admin-user-name">{user?.fullName || 'Admin User'}</p>
              <p className="admin-user-role">Super Admin</p>
            </div>
            <button className="logout-btn" onClick={handleLogout}>Logout</button>
          </div>
        </header>

        <div className="admin-nav-tabs">
          <button 
            className={`admin-nav-tab ${activeTab === 'overview' ? 'active' : ''}`}
            onClick={() => setActiveTab('overview')}
          >
            <span className="tab-icon">📊</span>
            <span className="tab-text">Overview</span>
          </button>
          <button 
            className={`admin-nav-tab ${activeTab === 'users' ? 'active' : ''}`}
            onClick={() => setActiveTab('users')}
          >
            <span className="tab-icon">👥</span>
            <span className="tab-text">Users</span>
          </button>
          <button 
            className={`admin-nav-tab ${activeTab === 'gigs' ? 'active' : ''}`}
            onClick={() => setActiveTab('gigs')}
          >
            <span className="tab-icon">💼</span>
            <span className="tab-text">Gigs</span>
          </button>
          <button 
            className={`admin-nav-tab ${activeTab === 'reports' ? 'active' : ''}`}
            onClick={() => setActiveTab('reports')}
          >
            <span className="tab-icon">🚩</span>
            <span className="tab-text">Reports</span>
          </button>
        </div>

        <div className="admin-content">
          {activeTab === 'overview' && stats && (
            <div className="dashboard-overview">
              <div className="stats-grid">
                <div className="stat-card">
                  <div className="stat-icon users">👥</div>
                  <div className="stat-content">
                    <p className="stat-label">Total Users</p>
                    <h3 className="stat-number">{stats.totalUsers}</h3>
                    <div className="stat-breakdown">
                      <span>{stats.creators} Creators</span>
                      <span>{stats.clients} Companies</span>
                    </div>
                  </div>
                </div>

                <div className="stat-card">
                  <div className="stat-icon gigs">💼</div>
                  <div className="stat-content">
                    <p className="stat-label">Total Gigs</p>
                    <h3 className="stat-number">{stats.totalGigs}</h3>
                    <div className="stat-breakdown">
                      <span>{stats.activeGigs} Active</span>
                      <span>{stats.completedGigs} Completed</span>
                    </div>
                  </div>
                </div>

                <div className="stat-card">
                  <div className="stat-icon earnings">💰</div>
                  <div className="stat-content">
                    <p className="stat-label">Revenue (10%)</p>
                    <h3 className="stat-number earnings">₦{stats.commission.toLocaleString()}</h3>
                    <div className="stat-breakdown">
                      <span>Total: ₦{stats.totalRevenue.toLocaleString()}</span>
                    </div>
                  </div>
                </div>

                <div className="stat-card">
                  <div className="stat-icon applications">📝</div>
                  <div className="stat-content">
                    <p className="stat-label">Applications</p>
                    <h3 className="stat-number">{stats.applications}</h3>
                    <div className="stat-breakdown">
                      <span>Growth: {stats.growthRate}%</span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="dashboard-sections-grid">
                <div className="dashboard-section recent-activity">
                  <h3>Recent Activity</h3>
                  <div className="activity-timeline">
                    {stats.recentActivity.map((activity, index) => (
                      <div key={index} className="timeline-item">
                        <div className="timeline-icon">{activity.icon}</div>
                        <div className="timeline-content">
                          <p>{activity.description}</p>
                          <span className="timeline-time">{activity.time}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="dashboard-section alerts">
                  <h3>Action Required</h3>
                  <div className="alerts-list">
                    {stats.pendingVerifications > 0 && (
                      <div className="alert-item warning">
                        <span className="alert-icon">👤</span>
                        <p>{stats.pendingVerifications} users pending verification</p>
                        <button onClick={() => setActiveTab('users')}>Review</button>
                      </div>
                    )}
                    {stats.newReports > 0 && (
                      <div className="alert-item danger">
                        <span className="alert-icon">🚩</span>
                        <p>{stats.newReports} new reports to review</p>
                        <button onClick={() => setActiveTab('reports')}>Review</button>
                      </div>
                    )}
                    {stats.flaggedContent > 0 && (
                      <div className="alert-item info">
                        <span className="alert-icon">💼</span>
                        <p>{stats.flaggedContent} gigs flagged for review</p>
                        <button onClick={() => setActiveTab('gigs')}>Review</button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'users' && (
            <div className="admin-section">
              <div className="section-header">
                <h2 className="section-title">User Management</h2>
                <div className="search-container">
                  <input type="text" placeholder="Search users..." />
                </div>
              </div>
              <div className="users-table-container">
                <table className="users-table">
                  <thead>
                    <tr>
                      <th>User</th>
                      <th>Type</th>
                      <th>Status</th>
                      <th>Joined</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {users.map(u => (
                      <tr key={u.id}>
                        <td>
                          <div className="user-info">
                            <div className="user-avatar">{u.fullName.charAt(0)}</div>
                            <div className="user-details">
                              <p className="user-name">{u.fullName}</p>
                              <p className="user-email">{u.email}</p>
                            </div>
                          </div>
                        </td>
                        <td><span className={`role-badge ${u.userType}`}>{u.userType}</span></td>
                        <td><span className={`status-badge ${u.status}`}>{u.status}</span></td>
                        <td>{new Date(u.createdAt).toLocaleDateString()}</td>
                        <td>
                          <div className="action-buttons">
                            <button className="btn-view">View</button>
                            <button className="btn-warning">Suspend</button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {activeTab === 'gigs' && (
            <div className="section-placeholder">
              <h2>Gig Management</h2>
              <p>Content coming soon...</p>
            </div>
          )}

          {activeTab === 'reports' && (
            <div className="section-placeholder">
              <h2>Reports & Moderation</h2>
              <p>Content coming soon...</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Admin;
