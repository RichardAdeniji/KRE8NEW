import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { FaUser, FaStar, FaCheckCircle, FaTimesCircle, FaComment, FaEye, FaClock, FaArrowLeft, FaEnvelope, FaPhone, FaExternalLinkAlt } from 'react-icons/fa';
import { buildApiUrl } from '../utils/api';
import { toast } from 'react-toastify';
import '../styles/ApplicationManagement.css';

const ApplicationManagement = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [gig, setGig] = useState(null);
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [processingApplication, setProcessingApplication] = useState(null);

  useEffect(() => {
    fetchGigAndApplications();
  }, [id]);

  const fetchGigAndApplications = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('kre8_token');
      
      // Fetch gig details
      const gigResponse = await fetch(buildApiUrl(`/gigs/${id}`), {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      
      // Fetch applications
      const applicationsResponse = await fetch(buildApiUrl(`/gigs/${id}/applications`), {
        headers: { 'Authorization': `Bearer ${token}` }
      });

      const gigData = await gigResponse.json();
      const applicationsData = await applicationsResponse.json();

      if (gigData.success) {
        setGig(gigData.gig);
      } else {
        toast.error('Failed to load gig details');
        navigate('/gigs');
        return;
      }

      if (applicationsData.success) {
        setApplications(applicationsData.applications);
      } else {
        toast.error('Failed to load applications');
      }
    } catch (error) {
      console.error('Error fetching data:', error);
      toast.error('Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleApplicationStatus = async (applicationId, status) => {
    try {
      setProcessingApplication(applicationId);
      const token = localStorage.getItem('kre8_token');
      
      const response = await fetch(buildApiUrl(`/gigs/applications/${applicationId}/status`), {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ status })
      });

      const data = await response.json();

      if (data.success) {
        toast.success(`Application ${status} successfully`);
        // Update local state
        setApplications(prev => 
          prev.map(app => 
            app.id === applicationId 
              ? { ...app, status }
              : app
          )
        );
      } else {
        toast.error(data.message || `Failed to ${status} application`);
      }
    } catch (error) {
      console.error('Error updating application status:', error);
      toast.error('Network error. Please try again.');
    } finally {
      setProcessingApplication(null);
    }
  };

  const handleContactIntent = async (applicationId, contactMethod) => {
    try {
      const token = localStorage.getItem('kre8_token');
      
      const response = await fetch(buildApiUrl(`/gigs/applications/${applicationId}/contact-intent`), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ contactMethod })
      });

      const data = await response.json();

      if (data.success) {
        toast.success('Applicant has been notified');
      } else {
        toast.error(data.message || 'Failed to notify applicant');
      }
    } catch (error) {
      console.error('Error recording contact intent:', error);
      toast.error('Network error. Please try again.');
    }
  };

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
        return 'Pending Review';
      case 'accepted':
        return 'Accepted';
      case 'rejected':
        return 'Not Selected';
      default:
        return 'Unknown';
    }
  };

  if (loading) {
    return (
      <div className="application-management-container">
        <div className="loading-state">
          <div className="spinner"></div>
          <p>Loading applications...</p>
        </div>
      </div>
    );
  }

  if (!gig) {
    return (
      <div className="application-management-container">
        <div className="error-state">
          <h2>Gig Not Found</h2>
          <p>The gig you're looking for doesn't exist.</p>
          <button onClick={() => navigate('/gigs')} className="btn-primary">
            Back to Gigs
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="application-management-container">
      <div className="management-header">
        <button onClick={() => navigate(-1)} className="back-button">
          <FaArrowLeft /> Back
        </button>
        <div className="header-content">
          <h1>Manage Applications</h1>
          <div className="gig-info">
            <h2>{gig.title}</h2>
            <div className="gig-meta">
              <span className="category-pill">{gig.category}</span>
              <span className="price">₦{gig.price}</span>
            </div>
          </div>
        </div>
      </div>

      <div className="applications-content">
        {applications.length === 0 ? (
          <div className="no-applications">
            <FaUser className="icon" />
            <h3>No applications yet</h3>
            <p>Applications will appear here when freelancers apply to your gig.</p>
          </div>
        ) : (
          <div className="applications-grid">
            {applications.map((application) => (
              <div key={application.id} className="application-card">
                <div className="application-header">
                  <div className="applicant-info">
                    <div className="applicant-avatar">
                      {application.applicant.fullName?.[0] || 'U'}
                    </div>
                    <div className="applicant-details">
                      <h4>{application.applicant.fullName}</h4>
                      <p>@{application.applicant.username}</p>
                      <div className="applicant-rating">
                        <FaStar className="star" />
                        <span>5.0</span>
                        <span className="review-count">(12 reviews)</span>
                      </div>
                    </div>
                  </div>
                  <div className="application-status">
                    {getStatusIcon(application.status)}
                    <span className="status-text">{getStatusText(application.status)}</span>
                  </div>
                </div>

                <div className="application-content">
                  {application.message && (
                    <div className="application-message">
                      <h5>Cover Letter</h5>
                      <p>{application.message}</p>
                    </div>
                  )}

                  <div className="proposal-details">
                    {application.proposedRate && (
                      <div className="proposal-item">
                        <span className="label">Proposed Rate:</span>
                        <span className="value">₦{application.proposedRate}</span>
                      </div>
                    )}
                    {application.proposedDeliveryTime && (
                      <div className="proposal-item">
                        <span className="label">Delivery Time:</span>
                        <span className="value">{application.proposedDeliveryTime} days</span>
                      </div>
                    )}
                    {application.portfolioLink && (
                      <div className="proposal-item">
                        <span className="label">Portfolio Link:</span>
                        <a 
                          href={application.portfolioLink} 
                          target="_blank" 
                          rel="noopener noreferrer"
                          className="portfolio-link"
                        >
                          <FaExternalLinkAlt /> View Portfolio
                        </a>
                      </div>
                    )}
                  </div>

                  <div className="applicant-contact-details">
                    <h5>Contact Information</h5>
                    <div className="contact-details-grid">
                      {application.applicant.email && (
                        <div className="contact-item">
                          <FaEnvelope className="contact-icon" />
                          <div className="contact-info">
                            <span className="contact-label">Email</span>
                            <a 
                              href={`mailto:${application.applicant.email}`}
                              onClick={() => handleContactIntent(application.id, 'email')}
                              className="contact-value"
                            >
                              {application.applicant.email}
                            </a>
                          </div>
                        </div>
                      )}
                      {application.applicant.phoneNumber && (
                        <div className="contact-item">
                          <FaPhone className="contact-icon" />
                          <div className="contact-info">
                            <span className="contact-label">Phone</span>
                            <a 
                              href={`tel:${application.applicant.phoneNumber}`}
                              onClick={() => handleContactIntent(application.id, 'phone')}
                              className="contact-value"
                            >
                              {application.applicant.phoneNumber}
                            </a>
                          </div>
                        </div>
                      )}
                    </div>
                    <div className="profile-link">
                      <Link 
                        to={`/profile/${application.applicant.username}`}
                        className="view-profile-link"
                      >
                        <FaEye /> View Full Profile
                      </Link>
                    </div>
                  </div>

                  <div className="application-actions">
                    {application.status === 'pending' && (
                      <>
                        <button
                          className="action-btn accept-btn"
                          onClick={() => handleApplicationStatus(application.id, 'accepted')}
                          disabled={processingApplication === application.id}
                        >
                          <FaCheckCircle /> Accept
                        </button>
                        <button
                          className="action-btn reject-btn"
                          onClick={() => handleApplicationStatus(application.id, 'rejected')}
                          disabled={processingApplication === application.id}
                        >
                          <FaTimesCircle /> Reject
                        </button>
                      </>
                    )}
                    {application.status === 'accepted' && (
                      <div className="accepted-status">
                        <FaCheckCircle className="accepted-icon" />
                        <span>Application Accepted</span>
                      </div>
                    )}
                    {application.status === 'rejected' && (
                      <div className="rejected-status">
                        <FaTimesCircle className="rejected-icon" />
                        <span>Application Rejected</span>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="applications-content">
        {applications.length === 0 ? (
          <div className="no-applications">
            <FaUser className="icon" />
            <h3>No applications yet</h3>
            <p>Applications will appear here when freelancers apply to your gig.</p>
          </div>
        ) : (
          <div className="applications-grid">
            {applications.map((application) => (
              <div key={application.id} className="application-card">
                <div className="application-header">
                  <div className="applicant-info">
                    <div className="applicant-avatar">
                      {application.applicant.fullName?.[0] || 'U'}
                    </div>
                    <div className="applicant-details">
                      <h4>{application.applicant.fullName}</h4>
                      <p>@{application.applicant.username}</p>
                      <div className="applicant-rating">
                        <FaStar className="star" />
                        <span>5.0</span>
                        <span className="review-count">(12 reviews)</span>
                      </div>
                    </div>
                  </div>
                  <div className="application-status">
                    {getStatusIcon(application.status)}
                    <span className="status-text">{getStatusText(application.status)}</span>
                  </div>
                </div>

                <div className="application-content">
                  {application.message && (
                    <div className="application-message">
                      <h5>Cover Letter</h5>
                      <p>{application.message}</p>
                    </div>
                  )}

                  <div className="proposal-details">
                    {application.proposedRate && (
                      <div className="proposal-item">
                        <span className="label">Proposed Rate:</span>
                        <span className="value">₦{application.proposedRate}</span>
                      </div>
                    )}
                    {application.proposedDeliveryTime && (
                      <div className="proposal-item">
                        <span className="label">Delivery Time:</span>
                        <span className="value">{application.proposedDeliveryTime} days</span>
                      </div>
                    )}
                    {application.portfolioLink && (
                      <div className="proposal-item">
                        <span className="label">Portfolio Link:</span>
                        <a 
                          href={application.portfolioLink} 
                          target="_blank" 
                          rel="noopener noreferrer"
                          className="portfolio-link"
                        >
                          <FaExternalLinkAlt /> View Portfolio
                        </a>
                      </div>
                    )}
                  </div>

                  <div className="applicant-contact-details">
                    <h5>Contact Information</h5>
                    <div className="contact-details-grid">
                      {application.applicant.email && (
                        <div className="contact-item">
                          <FaEnvelope className="contact-icon" />
                          <div className="contact-info">
                            <span className="contact-label">Email</span>
                            <a 
                              href={`mailto:${application.applicant.email}`}
                              onClick={() => handleContactIntent(application.id, 'email')}
                              className="contact-value"
                            >
                              {application.applicant.email}
                            </a>
                          </div>
                        </div>
                      )}
                      {application.applicant.phoneNumber && (
                        <div className="contact-item">
                          <FaPhone className="contact-icon" />
                          <div className="contact-info">
                            <span className="contact-label">Phone</span>
                            <a 
                              href={`tel:${application.applicant.phoneNumber}`}
                              onClick={() => handleContactIntent(application.id, 'phone')}
                              className="contact-value"
                            >
                              {application.applicant.phoneNumber}
                            </a>
                          </div>
                        </div>
                      )}
                    </div>
                    <div className="profile-link">
                      <Link 
                        to={`/profile/${application.applicant.username}`}
                        className="view-profile-link"
                      >
                        <FaEye /> View Full Profile
                      </Link>
                    </div>
                  </div>

                  <div className="application-actions">
                    {application.status === 'pending' && (
                      <>
                        <button
                          className="action-btn accept-btn"
                          onClick={() => handleApplicationStatus(application.id, 'accepted')}
                          disabled={processingApplication === application.id}
                        >
                          <FaCheckCircle /> Accept
                        </button>
                        <button
                          className="action-btn reject-btn"
                          onClick={() => handleApplicationStatus(application.id, 'rejected')}
                          disabled={processingApplication === application.id}
                        >
                          <FaTimesCircle /> Reject
                        </button>
                      </>
                    )}
                    {application.status === 'accepted' && (
                      <div className="accepted-status">
                        <FaCheckCircle className="accepted-icon" />
                        <span>Application Accepted</span>
                      </div>
                    )}
                    {application.status === 'rejected' && (
                      <div className="rejected-status">
                        <FaTimesCircle className="rejected-icon" />
                        <span>Application Rejected</span>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default ApplicationManagement;

