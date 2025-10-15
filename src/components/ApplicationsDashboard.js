import React, { useState, useEffect, useCallback } from 'react';
import { FaUser, FaStar, FaCheckCircle, FaTimesCircle, FaComment, FaEye, FaClock } from 'react-icons/fa';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import './ApplicationsDashboard.css';

const ApplicationsDashboard = ({ userId }) => {
  const navigate = useNavigate();
  const [gigs, setGigs] = useState([]);
  const [selectedGig, setSelectedGig] = useState(null);
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [processingApplication, setProcessingApplication] = useState(null);

  const fetchUserGigs = useCallback(async () => {
    try {
      const token = localStorage.getItem('kre8_token');
      const response = await fetch(`http://localhost:5000/api/gigs/user/${userId}`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (response.ok) {
        const data = await response.json();
        setGigs(data.gigs || []);
      } else {
        toast.error('Failed to load your gigs');
      }
    } catch (error) {
      console.error('Error fetching gigs:', error);
      toast.error('Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    fetchUserGigs();
  }, [fetchUserGigs]);

  const fetchGigApplications = async (gigId) => {
    try {
      const token = localStorage.getItem('kre8_token');
      const response = await fetch(`http://localhost:5000/api/gigs/${gigId}/applications`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (response.ok) {
        const data = await response.json();
        setApplications(data.applications || []);
      } else {
        toast.error('Failed to load applications');
      }
    } catch (error) {
      console.error('Error fetching applications:', error);
      toast.error('Network error. Please try again.');
    }
  };

  const handleGigSelect = (gig) => {
    setSelectedGig(gig);
    fetchGigApplications(gig.id);
  };

  const handleApplicationAction = async (applicationId, action) => {
    try {
      setProcessingApplication(applicationId);
      const token = localStorage.getItem('kre8_token');
      
      const response = await fetch(`http://localhost:5000/api/gigs/applications/${applicationId}/status`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ status: action })
      });

      const data = await response.json();

      if (response.ok) {
        toast.success(`Application ${action} successfully!`);
        
        // Refresh applications
        if (selectedGig) {
          fetchGigApplications(selectedGig.id);
        }
      } else {
        toast.error(data.message || `Failed to ${action} application`);
      }
    } catch (error) {
      console.error('Error processing application:', error);
      toast.error('Network error. Please try again.');
    } finally {
      setProcessingApplication(null);
    }
  };

  const handleMessageApplicant = async (applicantId, applicantName) => {
    try {
      const token = localStorage.getItem('kre8_token');
      
      // Create a conversation with the applicant
      const response = await fetch('http://localhost:5000/api/messages/conversations', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ 
          participantIds: [applicantId], // Backend will add current user automatically
          gigId: selectedGig?.id // Link to the current gig if available
        })
      });

      const data = await response.json();

      if (response.ok) {
        toast.success(`Conversation started with ${applicantName}`);
        // Navigate to the messages tab in profile
        navigate('/profile?tab=messages');
      } else {
        toast.error(data.message || 'Failed to start conversation');
      }
    } catch (error) {
      console.error('Error starting conversation:', error);
      toast.error('Network error. Please try again.');
    }
  };

  const handleViewProfile = (applicant) => {
    // Navigate to the applicant's profile using their username
    const username = applicant.username || applicant.id;
    navigate(`/profile/${username}`);
  };

  const getStatusBadge = (status) => {
    const statusConfig = {
      pending: { color: '#f39c12', text: 'Pending' },
      accepted: { color: '#27ae60', text: 'Accepted' },
      rejected: { color: '#e74c3c', text: 'Rejected' }
    };
    
    const config = statusConfig[status] || statusConfig.pending;
    return (
      <span 
        className="status-badge" 
        style={{ backgroundColor: config.color }}
      >
        {config.text}
      </span>
    );
  };

  const getTimeAgo = (dateString) => {
    const now = new Date();
    const date = new Date(dateString);
    const diffInHours = Math.floor((now - date) / (1000 * 60 * 60));
    
    if (diffInHours < 1) return 'Just now';
    if (diffInHours < 24) return `${diffInHours}h ago`;
    const diffInDays = Math.floor(diffInHours / 24);
    return `${diffInDays}d ago`;
  };

  if (loading) {
    return (
      <div className="applications-dashboard">
        <div className="loading-state">
          <div className="spinner"></div>
          <p>Loading your gigs...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="applications-dashboard">
      <div className="dashboard-header">
        <h2>Applications Dashboard</h2>
        <p>Manage applications for your posted gigs</p>
      </div>

      <div className="dashboard-content">
        {/* Gigs List */}
        <div className="gigs-sidebar">
          <h3>Your Gigs</h3>
          {gigs.length === 0 ? (
            <div className="empty-state">
              <p>You haven't posted any gigs yet.</p>
            </div>
          ) : (
            <div className="gigs-list">
              {gigs.map(gig => (
                <div 
                  key={gig.id} 
                  className={`gig-card ${selectedGig?.id === gig.id ? 'selected' : ''}`}
                  onClick={() => handleGigSelect(gig)}
                >
                  <div className="gig-header">
                    <h4>{gig.title}</h4>
                    <span className={`gig-status status-${gig.status}`}>
                      {gig.status}
                    </span>
                  </div>
                  <div className="gig-meta">
                    <span className="gig-category">{gig.category}</span>
                    <span className="gig-price">${gig.price}</span>
                  </div>
                  <div className="gig-stats">
                    <span className="applications-count">
                      <FaUser /> {gig.applications?.length || 0} applications
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Applications Panel */}
        <div className="applications-panel">
          {!selectedGig ? (
            <div className="no-selection">
              <FaEye className="icon" />
              <h3>Select a gig to view applications</h3>
              <p>Choose a gig from the left panel to see and manage applications.</p>
            </div>
          ) : (
            <div className="applications-content">
              <div className="applications-header">
                <h3>Applications for "{selectedGig.title}"</h3>
                <div className="gig-info">
                  <span className="gig-category">{selectedGig.category}</span>
                  <span className="gig-price">${selectedGig.price}</span>
                </div>
              </div>

              {applications.length === 0 ? (
                <div className="no-applications">
                  <FaUser className="icon" />
                  <h4>No applications yet</h4>
                  <p>Applications will appear here when creators apply to your gig.</p>
                </div>
              ) : (
                <div className="applications-list">
                  {applications.map(application => (
                    <div key={application.id} className="application-card">
                      <div className="applicant-header">
                        <div className="applicant-info">
                          <div className="applicant-avatar">
                            {application.applicant.fullName.charAt(0).toUpperCase()}
                          </div>
                          <div className="applicant-details">
                            <h4>{application.applicant.fullName}</h4>
                            <p className="applicant-username">@{application.applicant.username}</p>
                            <div className="applicant-rating">
                              <FaStar className="star" />
                              <span>New</span>
                              <span className="review-count">(No reviews yet)</span>
                            </div>
                          </div>
                        </div>
                        <div className="application-meta">
                          {getStatusBadge(application.status)}
                          <span className="application-time">
                            <FaClock /> {getTimeAgo(application.createdAt)}
                          </span>
                        </div>
                      </div>

                      <div className="application-content">
                        <div className="application-message">
                          <h5>Cover Message:</h5>
                          <p>{application.message || 'No message provided.'}</p>
                        </div>

                        {(application.proposedRate || application.proposedDeliveryTime) && (
                          <div className="proposed-terms">
                            {application.proposedRate && (
                              <div className="term">
                                <span className="term-label">Proposed Rate:</span>
                                <span className="term-value">${application.proposedRate}</span>
                              </div>
                            )}
                            {application.proposedDeliveryTime && (
                              <div className="term">
                                <span className="term-label">Delivery Time:</span>
                                <span className="term-value">{application.proposedDeliveryTime} days</span>
                              </div>
                            )}
                          </div>
                        )}

                        <div className="applicant-skills">
                          <h5>Skills:</h5>
                          <div className="skills-tags">
                            {application.applicant.primarySkill && (
                              <span className="skill-tag">{application.applicant.primarySkill}</span>
                            )}
                            {application.applicant.secondarySkill && (
                              <span className="skill-tag">{application.applicant.secondarySkill}</span>
                            )}
                            {application.applicant.additionalSkills && (
                              <span className="skill-tag">{application.applicant.additionalSkills}</span>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="application-actions">
                        {application.status === 'pending' && (
                          <>
                            <button 
                              className="btn-accept"
                              onClick={() => handleApplicationAction(application.id, 'accepted')}
                              disabled={processingApplication === application.id}
                            >
                              <FaCheckCircle /> Accept
                            </button>
                            <button 
                              className="btn-reject"
                              onClick={() => handleApplicationAction(application.id, 'rejected')}
                              disabled={processingApplication === application.id}
                            >
                              <FaTimesCircle /> Decline
                            </button>
                          </>
                        )}
                        <button 
                          className="btn-message"
                          onClick={() => handleMessageApplicant(application.applicant.id, application.applicant.fullName)}
                        >
                          <FaComment /> Message
                        </button>
                        <button 
                          className="btn-profile"
                          onClick={() => handleViewProfile(application.applicant)}
                        >
                          View Profile
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ApplicationsDashboard;
