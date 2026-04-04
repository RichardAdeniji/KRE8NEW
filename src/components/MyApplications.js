import React, { useState, useEffect, useCallback } from 'react';
import { FaClock, FaCheckCircle, FaTimesCircle, FaEye, FaComment, FaStar } from 'react-icons/fa';
import { Link } from 'react-router-dom';
import { toast } from 'react-toastify';
import { useNotifications } from '../context/NotificationContext';
import { buildApiUrl } from '../utils/api';
import './MyApplications.css';

const MyApplications = ({ userId }) => {
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all'); // all, pending, accepted, rejected
  const { addNotification } = useNotifications();

  const fetchMyApplications = useCallback(async () => {
    try {
      const token = localStorage.getItem('kre8_token');
      const response = await fetch(buildApiUrl('/gigs/my-applications'), {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (response.ok) {
        const data = await response.json();
        const newApplications = data.applications || [];
        
        // Check for status changes to trigger notifications
        if (applications.length > 0) {
          newApplications.forEach(newApp => {
            const oldApp = applications.find(app => app.id === newApp.id);
            
            // Check if application was accepted
            if (oldApp && oldApp.status !== 'accepted' && newApp.status === 'accepted') {
              addNotification({
                type: 'success',
                title: 'Application Accepted!',
                message: `Your application for "${newApp.gig?.title || 'the gig'}" has been accepted!`,
                action: `/gigs/${newApp.gigId}`,
                metadata: { 
                  type: 'application_accepted',
                  gigId: newApp.gigId,
                  applicationId: newApp.id
                }
              });
              
              // toast.success(`Application accepted for "${newApp.gig?.title || 'the gig'}"!`);
            }
            
            // Check if application was rejected
            if (oldApp && oldApp.status !== 'rejected' && newApp.status === 'rejected') {
              addNotification({
                type: 'error',
                title: 'Application Rejected',
                message: `Your application for "${newApp.gig?.title || 'the gig'}" was not selected.`,
                action: `/gigs/${newApp.gigId}`,
                metadata: { 
                  type: 'application_rejected',
                  gigId: newApp.gigId,
                  applicationId: newApp.id
                }
              });
              
              // toast.error(`Application rejected for "${newApp.gig?.title || 'the gig'}"`);
            }
          });
        }
        
        setApplications(newApplications);
      } else {
        toast.error('Failed to load your applications');
      }
    } catch (error) {
      console.error('Error fetching applications:', error);
      toast.error('Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  }, [userId, applications, addNotification]);

  useEffect(() => {
    fetchMyApplications();
  }, [fetchMyApplications]);

  // Poll for application status updates every 30 seconds
  useEffect(() => {
    const interval = setInterval(() => {
      fetchMyApplications();
    }, 30000);

    return () => clearInterval(interval);
  }, [fetchMyApplications]);

  const getStatusIcon = (status) => {
    switch (status) {
      case 'pending':
        return <FaClock className="status-icon pending" />;
      case 'accepted':
        return <FaCheckCircle className="status-icon accepted" />;
      case 'rejected':
        return <FaTimesCircle className="status-icon rejected" />;
      default:
        return <FaClock className="status-icon pending" />;
    }
  };

  const getStatusText = (status) => {
    switch (status) {
      case 'pending':
        return 'Under Review';
      case 'accepted':
        return 'Accepted';
      case 'rejected':
        return 'Not Selected';
      default:
        return 'Unknown';
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'pending':
        return '#f39c12';
      case 'accepted':
        return '#27ae60';
      case 'rejected':
        return '#e74c3c';
      default:
        return '#888';
    }
  };

  const getTimeAgo = (dateString) => {
    const now = new Date();
    const date = new Date(dateString);
    const diffInHours = Math.floor((now - date) / (1000 * 60 * 60));
    
    if (diffInHours < 1) return 'Just now';
    if (diffInHours < 24) return `${diffInHours}h ago`;
    const diffInDays = Math.floor(diffInHours / 24);
    if (diffInDays < 7) return `${diffInDays}d ago`;
    const diffInWeeks = Math.floor(diffInDays / 7);
    return `${diffInWeeks}w ago`;
  };

  const filteredApplications = applications.filter(app => {
    if (filter === 'all') return true;
    return app.status === filter;
  });

  const getFilterCounts = () => {
    return {
      all: applications.length,
      pending: applications.filter(app => app.status === 'pending').length,
      accepted: applications.filter(app => app.status === 'accepted').length,
      rejected: applications.filter(app => app.status === 'rejected').length
    };
  };

  const counts = getFilterCounts();

  if (loading) {
    return (
      <div className="my-applications">
        <div className="loading-state">
          <div className="spinner"></div>
          <p>Loading your applications...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="my-applications">
      <div className="applications-header">
        <h2>My Applications</h2>
        <p>Track the status of your gig applications</p>
      </div>

      {/* Filter Tabs */}
      <div className="filter-tabs">
        <button 
          className={`filter-tab ${filter === 'all' ? 'active' : ''}`}
          onClick={() => setFilter('all')}
        >
          All ({counts.all})
        </button>
        <button 
          className={`filter-tab ${filter === 'pending' ? 'active' : ''}`}
          onClick={() => setFilter('pending')}
        >
          Under Review ({counts.pending})
        </button>
        <button 
          className={`filter-tab ${filter === 'accepted' ? 'active' : ''}`}
          onClick={() => setFilter('accepted')}
        >
          Accepted ({counts.accepted})
        </button>
        <button 
          className={`filter-tab ${filter === 'rejected' ? 'active' : ''}`}
          onClick={() => setFilter('rejected')}
        >
          Not Selected ({counts.rejected})
        </button>
      </div>

      {/* Applications List */}
      {filteredApplications.length === 0 ? (
        <div className="empty-state">
          <div className="empty-icon">
            {filter === 'all' ? (
              <FaEye />
            ) : filter === 'pending' ? (
              <FaClock />
            ) : filter === 'accepted' ? (
              <FaCheckCircle />
            ) : (
              <FaTimesCircle />
            )}
          </div>
          <h3>
            {filter === 'all' 
              ? 'No applications yet' 
              : `No ${filter} applications`}
          </h3>
          <p>
            {filter === 'all' 
              ? 'Start applying to gigs to see them here.'
              : `You don't have any ${filter} applications at the moment.`}
          </p>
          {filter === 'all' && (
            <Link to="/gigs" className="btn-primary">
              Browse Gigs
            </Link>
          )}
        </div>
      ) : (
        <div className="applications-list">
          {filteredApplications.map(application => (
            <div key={application.id} className="application-card">
              <div className="application-header">
                <div className="gig-info">
                  <h3>{application.gig.title}</h3>
                  <div className="gig-meta">
                    <span className="gig-category">{application.gig.category}</span>
                    <span className="gig-price">${application.gig.price}</span>
                    <span className="application-date">
                      Applied {getTimeAgo(application.createdAt)}
                    </span>
                  </div>
                </div>
                <div className="application-status">
                  {getStatusIcon(application.status)}
                  <span 
                    className="status-text"
                    style={{ color: getStatusColor(application.status) }}
                  >
                    {getStatusText(application.status)}
                  </span>
                </div>
              </div>

              <div className="application-content">
                <div className="client-info">
                  <div className="client-details">
                    <h4>Client: {application.gig.createdBy.fullName}</h4>
                    <p>@{application.gig.createdBy.username}</p>
                  </div>
                  <div className="client-rating">
                    <FaStar className="star" />
                    <span>New</span>
                    <span className="review-count">(No reviews yet)</span>
                  </div>
                </div>

                {application.message && (
                  <div className="application-message">
                    <h5>Your Application:</h5>
                    <p>"{application.message}"</p>
                  </div>
                )}

                {application.proposedRate && (
                  <div className="proposed-terms">
                    <div className="term">
                      <span className="term-label">Your Proposed Rate:</span>
                      <span className="term-value">${application.proposedRate}</span>
                    </div>
                    {application.proposedDeliveryTime && (
                      <div className="term">
                        <span className="term-label">Delivery Time:</span>
                        <span className="term-value">{application.proposedDeliveryTime} days</span>
                      </div>
                    )}
                    {application.portfolioLink && (
                      <div className="term">
                        <span className="term-label">Portfolio:</span>
                        <a href={application.portfolioLink} target="_blank" rel="noopener noreferrer" className="portfolio-link">
                          View Portfolio
                        </a>
                      </div>
                    )}
                  </div>
                )}
              </div>

              <div className="application-actions">
                <Link 
                  to={`/gig/${application.gig.id}`} 
                  className="btn-secondary"
                >
                  <FaEye /> View Gig
                </Link>
                
                {application.status === 'accepted' && (
                  <button className="btn-primary">
                    <FaComment /> Open Gig Room
                  </button>
                )}
                
                {application.status === 'pending' && (
                  <button className="btn-outline">
                    <FaComment /> Message Client
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default MyApplications;
