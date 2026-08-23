import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { FaUser, FaCheckCircle, FaTimesCircle, FaEye, FaClock, FaArrowLeft, FaEnvelope, FaPhone, FaExternalLinkAlt, FaSearch } from 'react-icons/fa';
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
  const [filterStatus, setFilterStatus] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');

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

  const filteredApplications = applications.filter(app => {
    const matchesStatus = filterStatus === 'all' || app.status === filterStatus;
    const matchesSearch = searchQuery === '' ||
      app.applicant.fullName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      app.applicant.username.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (app.message && app.message.toLowerCase().includes(searchQuery.toLowerCase()));
    return matchesStatus && matchesSearch;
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
        </div>
      </div>

      {/* Job Details Summary */}
      {gig && (
        <div className="job-summary-section">
          <div className="job-summary-left">
            <h2>{gig.title}</h2>
            <div className="job-meta-grid">
              <div className="job-meta-item">
                <span className="meta-label">Salary Range:</span>
                <span className="meta-value">{gig.priceRange ? `₦${gig.priceRange}` : (gig.price > 0 ? `₦${parseFloat(gig.price).toLocaleString()}` : '')}</span>
              </div>
              <div className="job-meta-item">
                <span className="meta-label">Work Arrangement:</span>
                <span className="meta-value">{gig.workArrangement ? String(gig.workArrangement).toLowerCase().replace(/^(\w)/, m => m.toUpperCase()) : 'Remote'}</span>
              </div>
              <div className="job-meta-item">
                <span className="meta-label">Application Deadline:</span>
                <span className="meta-value">{gig.deadline ? new Date(gig.deadline).toLocaleDateString() : 'Open until filled'}</span>
              </div>
              <div className="job-meta-item">
                <span className="meta-label">Applicants:</span>
                <span className="meta-value applicant-count">{applications.length}</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Applicants Section */}
      <div className="applicants-section">
        <div className="applicants-header">
          <h2>Applicants</h2>
          
          {/* Filter Tabs */}
          <div className="filter-tabs">
            <button 
              className={`filter-tab ${filterStatus === 'all' ? 'active' : ''}`}
              onClick={() => setFilterStatus('all')}
            >
              All ({counts.all})
            </button>
            <button 
              className={`filter-tab ${filterStatus === 'pending' ? 'active' : ''}`}
              onClick={() => setFilterStatus('pending')}
            >
              Pending ({counts.pending})
            </button>
            <button 
              className={`filter-tab ${filterStatus === 'accepted' ? 'active' : ''}`}
              onClick={() => setFilterStatus('accepted')}
            >
              Accepted ({counts.accepted})
            </button>
            <button 
              className={`filter-tab ${filterStatus === 'rejected' ? 'active' : ''}`}
              onClick={() => setFilterStatus('rejected')}
            >
              Rejected ({counts.rejected})
            </button>
          </div>

          {/* Search Bar */}
          <div className="search-container">
            <FaSearch className="search-icon" />
            <input
              type="text"
              placeholder="Search applicants..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="search-input"
            />
          </div>
        </div>

        {/* Applicants List */}
        {loading ? (
          <div className="loading-state">
            <div className="spinner"></div>
            <p>Loading applicants...</p>
          </div>
        ) : filteredApplications.length === 0 ? (
          <div className="no-applications">
            <FaUser className="icon" />
            <h3>No applications found</h3>
            <p>{searchQuery ? `No applicants matching "${searchQuery}"` : `No ${filterStatus === 'all' ? '' : filterStatus} applications yet`}</p>
          </div>
        ) : (
          <div className="applicants-list">
            {filteredApplications.map((application) => (
              <div key={application.id} className="applicant-card">
                <div className="applicant-card-header">
                  <div className="applicant-main-info">
                    <div className="applicant-avatar-large">
                      {application.applicant.profilePicture ? (
                        <img 
                          src={application.applicant.profilePicture} 
                          alt={application.applicant.fullName}
                          className="applicant-profile-image"
                        />
                      ) : (
                        <span className="applicant-initial">
                          {application.applicant.fullName?.[0] || 'U'}
                        </span>
                      )}
                    </div>
                    <div className="applicant-details-large">
                      <h3>{application.applicant.fullName}</h3>
                      <p className="applicant-username">@{application.applicant.username}</p>
                    </div>
                  </div>
                  <div className="applicant-proposal-info">
                    <div className="proposal-stat">
                      <span className="proposal-label">Proposed Rate:</span>
                      <span className="proposal-amount">₦{application.proposedRate || 'Not specified'}</span>
                    </div>
                    <div className="proposal-stat">
                      <span className="proposal-label">Applied:</span>
                      <span className="proposal-date">{new Date(application.createdAt).toLocaleDateString()}</span>
                    </div>
                    <div className="application-status-badge status-{application.status}">
                      {getStatusIcon(application.status)}
                      <span className="status-label">{getStatusText(application.status)}</span>
                    </div>
                  </div>
                </div>

                <div className="applicant-experience">
                  <h4>Cover Letter</h4>
                  <p>{application.message || 'No cover letter provided.'}</p>
                </div>

                {application.applicant.primarySkill || application.applicant.secondarySkill || application.applicant.additionalSkills ? (
                  <div className="applicant-skills">
                    <h4>Skills</h4>
                    <div className="skills-tags">
                      {application.applicant.primarySkill && (
                        <span className="skill-tag primary">{application.applicant.primarySkill}</span>
                      )}
                      {application.applicant.secondarySkill && (
                        <span className="skill-tag secondary">{application.applicant.secondarySkill}</span>
                      )}
                      {application.applicant.additionalSkills && typeof application.applicant.additionalSkills === 'string' 
                        ? application.applicant.additionalSkills.split(',').slice(0, 3).map((skill, idx) => (
                          <span key={idx} className="skill-tag additional">{skill.trim()}</span>
                        ))
                        : Array.isArray(application.applicant.additionalSkills) && application.applicant.additionalSkills.slice(0, 3).map((skill, idx) => (
                          <span key={idx} className="skill-tag additional">{skill}</span>
                        ))
                      }
                    </div>
                  </div>
                ) : null}

                <div className="applicant-contact-actions">
                  <div className="contact-info-row">
                    {application.applicant.email && (
                      <div className="contact-info-item">
                        <FaEnvelope className="contact-icon" />
                        <a 
                          href={`mailto:${application.applicant.email}`}
                          onClick={() => handleContactIntent(application.id, 'email')}
                          className="contact-link"
                        >
                          {application.applicant.email}
                        </a>
                      </div>
                    )}
                    {application.applicant.phoneNumber && (
                      <div className="contact-info-item">
                        <FaPhone className="contact-icon" />
                        <a 
                          href={`tel:${application.applicant.phoneNumber}`}
                          onClick={() => handleContactIntent(application.id, 'phone')}
                          className="contact-link"
                        >
                          {application.applicant.phoneNumber}
                        </a>
                      </div>
                    )}
                    {application.portfolioLink && (
                      <div className="contact-info-item">
                        <FaExternalLinkAlt className="contact-icon" />
                        <a 
                          href={application.portfolioLink}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="contact-link"
                        >
                          Portfolio
                        </a>
                      </div>
                    )}
                  </div>

                  <div className="profile-link-section">
                    <Link 
                      to={`/profile/${application.applicant.username}`}
                      className="view-profile-link"
                    >
                      <FaEye /> View Full Profile
                    </Link>
                  </div>

                  <div className="action-buttons">
                    {application.status === 'pending' && (
                      <>
                        <button
                          className="action-button accept-button"
                          onClick={() => handleApplicationStatus(application.id, 'accepted')}
                          disabled={processingApplication === application.id}
                        >
                          <FaCheckCircle /> Accept
                        </button>
                        <button
                          className="action-button reject-button"
                          onClick={() => handleApplicationStatus(application.id, 'rejected')}
                          disabled={processingApplication === application.id}
                        >
                          <FaTimesCircle /> Reject
                        </button>
                      </>
                    )}
                    {application.status === 'accepted' && (
                      <div className="accepted-badge">
                        <FaCheckCircle /> Accepted
                      </div>
                    )}
                    {application.status === 'rejected' && (
                      <div className="rejected-badge">
                        <FaTimesCircle /> Rejected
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

