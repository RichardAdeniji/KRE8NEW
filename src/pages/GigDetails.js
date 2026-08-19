import React, { useState, useEffect } from 'react';
import { buildApiUrl } from '../utils/api';
import { useParams, useNavigate, Link, useLocation } from 'react-router-dom';
import { FaStar, FaRegStar, FaBookmark, FaRegBookmark, FaArrowLeft, FaPause, FaPlay, FaCheckCircle, FaEdit, FaPaperPlane, FaUser } from 'react-icons/fa';
import { toast } from 'react-toastify';
import { useUser } from '../context/UserContext';
import { useNotifications } from '../context/NotificationContext';
import '../styles/GigDetails.css';
import { GigDetailsSkeleton } from '../components/Skeleton';
import FormattedDescription from '../components/FormattedDescription';

const GigDetails = () => {
  const { id } = useParams();
  const locationHook = useLocation();
  const navigate = useNavigate();
  const searchParams = new URLSearchParams(locationHook.search);
  const shouldShowApplyForm = searchParams.get('apply') === '1';
  const { user, isAuthenticated, loading: authLoading } = useUser();
  const { addNotification } = useNotifications();
  const [gig, setGig] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isSaved, setIsSaved] = useState(false);
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [relatedGigs, setRelatedGigs] = useState([]);
  const [showApplicationForm, setShowApplicationForm] = useState(false);
  const [applicationMessage, setApplicationMessage] = useState('');
  const [proposedRate, setProposedRate] = useState('');
  const [portfolioLink, setPortfolioLink] = useState('');
  const [isApplying, setIsApplying] = useState(false);

  // Track gig click/view
  const trackGigClick = async (gigId) => {
    try {
      const token = localStorage.getItem('kre8_token');
      const headers = {
        'Content-Type': 'application/json'
      };
      
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }

      await fetch(buildApiUrl(`/gigs/${gigId}/click`), {
        method: 'POST',
        headers
      });
    } catch (error) {
      // Silently fail - don't interrupt user experience
      console.log('Click tracking failed:', error);
    }
  };

  // Require login before viewing gig details
  useEffect(() => {
    if (authLoading) return;
    if (!isAuthenticated || !user) {
      toast.info('Please log in to view job details');
      navigate('/login', { state: { from: `/gig/${id}${locationHook.search || ''}` } });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authLoading, isAuthenticated, user, id]);

  useEffect(() => {
    const fetchGigDetails = async () => {
      try {
        if (authLoading) return;
        if (!isAuthenticated || !user) return;
        setLoading(true);
        const gigResponse = await fetch(buildApiUrl(`/gigs/${id}`), {
          headers: {
            'Authorization': `Bearer ${localStorage.getItem('kre8_token')}`
          }
        });
        
        // Only fetch saved gigs if user is authenticated
        let savedResponse = null;
        if (user) {
          savedResponse = await fetch(buildApiUrl('/saved-gigs'), {
            headers: {
              'Authorization': `Bearer ${localStorage.getItem('kre8_token')}`
            }
          });
        }

        const gigData = await gigResponse.json();
        let savedData = null;
        
        if (savedResponse) {
          savedData = await savedResponse.json();
        }

        console.log('Gig API Response:', gigData);
        console.log('Saved Gigs API Response:', savedData);

        if (gigData.success) {
          setGig(gigData.gig);
          
          // Track gig click/view
          trackGigClick(id);
          
          // Check if current gig is saved
          if (savedData && savedData.success) {
            const isGigSaved = savedData.savedGigs.some(sg => sg.gigId === id);
            setIsSaved(isGigSaved);
          }

          // Fetch related gigs
          const relatedResponse = await fetch(buildApiUrl(`/gigs?category=${gigData.gig.category}&limit=4`));
          const relatedData = await relatedResponse.json();
          if (relatedData.success) {
            // Filter out the current gig from related gigs
            const filteredGigs = relatedData.gigs.filter(g => g.id !== id);
            setRelatedGigs(filteredGigs);
          }
        } else {
          console.error('Gig API Error:', gigData);
          toast.error(gigData.message || 'Failed to load gig details');
          navigate('/gigs');
        }
      } catch (error) {
        console.error('Error fetching gig details:', error);
        toast.error('Failed to load gig details');
        navigate('/gigs');
      } finally {
        setLoading(false);
      }
    };

    fetchGigDetails();
  }, [id, navigate, user, isAuthenticated, authLoading]);

  // Show application form if URL has ?apply=1 parameter
  useEffect(() => {
    if (shouldShowApplyForm && gig) {
      setShowApplicationForm(true);
    }
  }, [shouldShowApplyForm, gig]);

  // Always show the apply view
  useEffect(() => {
    setShowApplicationForm(true);
  }, []);

  const handleSaveGig = async () => {
    if (!user) {
      toast.info('Please log in to save gigs');
      navigate('/login', { state: { from: `/gig/${id}` } });
      return;
    }

    try {
      const response = await fetch(buildApiUrl(`/saved-gigs/${id}`), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('kre8_token')}`
        },
      });

      const data = await response.json();
      
      if (data.success) {
        setIsSaved(data.saved);
        toast.success(data.saved ? 'Gig saved successfully' : 'Gig removed from saved');
      } else {
        toast.error(data.message || 'Failed to update saved status');
      }
    } catch (error) {
      console.error('Error saving gig:', error);
      toast.error('Failed to save gig');
    }
  };

  const handleStatusUpdate = async (newStatus) => {
    if (!user) {
      toast.error('Please log in to manage gigs');
      return;
    }

    try {
      setUpdatingStatus(true);
      const response = await fetch(buildApiUrl(`/gigs/${id}/status`), {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('kre8_token')}`
        },
        body: JSON.stringify({ status: newStatus })
      });

      const data = await response.json();
      
      if (data.success) {
        setGig(data.gig);
        toast.success(data.message);
      } else {
        toast.error(data.message || 'Failed to update gig status');
      }
    } catch (error) {
      console.error('Error updating gig status:', error);
      toast.error('Failed to update gig status');
    } finally {
      setUpdatingStatus(false);
    }
  };

  const handleApplyToGig = async () => {
    if (!user) {
      toast.info('Please log in to apply for jobs');
      navigate('/login', { state: { from: `/gig/${id}` } });
      return;
    }

    // Validate required fields
    if (!applicationMessage.trim()) {
      toast.error('Please write a cover message');
      return;
    }

    try {
      setIsApplying(true);
      const response = await fetch(buildApiUrl(`/gigs/${id}/apply`), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('kre8_token')}`
        },
        body: JSON.stringify({
          message: applicationMessage.trim(),
          proposedRate: proposedRate ? parseFloat(proposedRate) : null,
          portfolioLink: portfolioLink.trim() || null
        })
      });

      const data = await response.json();

      if (data.success) {
        toast.success('Application submitted successfully!');
        
        // Add notification for successful application
        addNotification({
          type: 'success',
          message: `Your application for "${gig.title}" has been submitted successfully!`,
          action: `/profile`
        });
        
        // Redirect to gigs page after successful application
        navigate('/gigs');
        
        setShowApplicationForm(false);
        setApplicationMessage('');
        setProposedRate('');
        setPortfolioLink('');
      } else {
        toast.error(data.message || 'Failed to submit application');
      }
    } catch (error) {
      console.error('Error applying to gig:', error);
      toast.error('Failed to submit application');
    } finally {
      setIsApplying(false);
    }
  };

  // Render star ratings
  const renderStars = (rating) => {
    const stars = [];
    for (let i = 1; i <= 5; i++) {
      stars.push(
        i <= rating ? (
          <FaStar key={i} className="star filled" />
        ) : (
          <FaRegStar key={i} className="star" />
        )
      );
    }
    return stars;
  };

// Show loading state while fetching gig data
  if (loading) {
    return <GigDetailsSkeleton />;
  }

  // Remove the requirement for authentication to view gig details
  if (!gig) {
    return (
      <div className="gig-details-container">
        <div className="error-state">
          <h2>Job Not Found</h2>
          <p>The job you are looking for does not exist or has been removed.</p>
          <button className="back-button" onClick={() => navigate('/gigs')}>
            <FaArrowLeft /> Back to Jobs
          </button>
        </div>
      </div>
    );
  }

  // Determine if current user is the owner
  const isOwner = user && (user.id === gig.createdById);

  // Full-page Apply view
  if (showApplicationForm) {
    return (
      <div className="apply-page-container">
        <button onClick={() => navigate('/gigs')} className="back-button">
          <FaArrowLeft /> Back to Jobs
        </button>

        <div className="apply-page-header">
          <h1>Apply for <span className="highlight">Job</span></h1>
          <p>Make your best pitch and land this opportunity</p>
        </div>

        <div className="apply-grid">
          {/* Left: Gig Details Card */}
          <aside className="apply-gig-card">
            <h3>Job Details</h3>
            <div className="apply-gig-summary">
              <div className="apply-gig-title">
                <span className="category-pill">{gig.category}</span>
                <h4>{gig.title}</h4>
                <div className="client-info">
                  <div className="client-avatar">
                    <FaUser />
                  </div>
                  <div className="client-details">
                    {gig.isImported ? (
                      <>
                        <h4>KRE8 RSS IMPORT</h4>
                        <p className="company-name">{gig.companyName || 'Imported from RSS'}</p>
                        <p className="client-location">{gig.location || 'Remote'}</p>
                      </>
                    ) : (
                      <>
                        <h4>{gig.isGuest ? gig.guestName : (gig.createdBy?.fullName || 'Anonymous Client')}</h4>
                        {gig.companyName && (
                          <p className="company-name">{gig.companyName}</p>
                        )}
                        <p className="client-location">{gig.location || gig.createdBy?.location || 'Remote'}</p>
                      </>
                    )}
                  </div>
                </div>
              </div>

              {gig.description && (
                <FormattedDescription
                  text={gig.description}
                  className="apply-gig-description formatted-job-description"
                />
              )}

              {gig.modeOfApplication && (
                <div className="apply-mode-application">
                  <h5>How to apply</h5>
                  <FormattedDescription
                    text={gig.modeOfApplication}
                    className="formatted-job-description formatted-job-description--compact"
                  />
                </div>
              )}

              <ul className="apply-gig-meta">
                <li>
                  <span className="meta-label">Salary/Pay</span>
                  <span className="meta-value">{gig.negotiable ? 'Negotiable' : (gig.priceRange ? `₦${gig.priceRange}` : (gig.price === 0 ? 'Negotiable' : `₦${gig.price}`))}</span>
                </li>
                {gig.salary && (
                  <li>
                    <span className="meta-label">Salary</span>
                    <span className="meta-value">{gig.salary}</span>
                  </li>
                )}
                <li>
                  <span className="meta-label">Location</span>
                  <span className="meta-value">{gig.location || gig.createdBy?.location || 'Remote'}</span>
                </li>
                {gig.workArrangement && (
                  <li>
                    <span className="meta-label">Work Arrangement</span>
                    <span className="meta-value">{String(gig.workArrangement).toLowerCase().replace(/^(\w)/, m => m.toUpperCase())}</span>
                  </li>
                )}
                {gig.source && (
                  <li>
                    <span className="meta-label">Source</span>
                    <span className="meta-value">{gig.source}</span>
                  </li>
                )}
              </ul>

              {(gig.skills || gig.requirements) && (
                <div className="apply-required-skills">
                  <div className="section-label">Required Skills</div>
                  <div className="skills-wrap">
                    {(gig.skills || gig.requirements || '')
                      .split(',')
                      .map(s => s.trim())
                      .filter(Boolean)
                      .map((skill, idx) => (
                        <span key={idx} className="skill-pill">{skill}</span>
                      ))}
                  </div>
                </div>
              )}
            </div>
          </aside>

          {/* Right: Profile + Application Form */}
          <main className="apply-main">
            <section className="apply-profile-card">
              <h3>Your Profile</h3>
              <div className="profile-row">
                <div className="avatar-initial">
                  {user?.fullName?.[0] || 'U'}
                </div>
                <div className="profile-info">
                  <div className="profile-name">{user?.fullName || 'Your Name'}</div>
                  <div className="profile-username">@{user?.username || 'username'}</div>
                  <div className="skills-wrap">
                    {[user?.primarySkill, user?.secondarySkill]
                      .filter(Boolean)
                      .map((tag, i) => (
                        <span key={i} className="skill-pill small">{tag}</span>
                      ))}
                  </div>
                </div>
              </div>
            </section>

            <section className="apply-section">
              <h3>Your Pitch</h3>
              <div className="form-group">
                <label>Cover Letter *</label>
                <textarea
                  placeholder="Tell the client why you're the perfect fit for this gig..."
                  value={applicationMessage}
                  onChange={(e) => setApplicationMessage(e.target.value)}
                  rows={6}
                  maxLength={800}
                />
                <div className="character-count">{applicationMessage.length}/800 characters</div>
              </div>
            </section>

            <section className="apply-section">
              <h3>Proposal Details</h3>
              <div className="form-row">
                <div className="form-group half-width">
                  <label>Your Proposed Budget (₦)</label>
                  <input
                    type="number"
                    placeholder="Between e.g., 800 - 1500"
                    value={proposedRate}
                    onChange={(e) => setProposedRate(e.target.value)}
                    min="0"
                    step="1"
                  />
                </div>
              </div>

              <div className="form-group">
                <label>Portfolio Links (optional)</label>
                <input
                  type="url"
                  placeholder="Share links to relevant work samples (one per line)"
                  value={portfolioLink}
                  onChange={(e) => setPortfolioLink(e.target.value)}
                />
              </div>

              <div className="apply-actions">
                <button
                  className="submit-application-btn"
                  onClick={handleApplyToGig}
                  disabled={isApplying || !applicationMessage.trim()}
                >
                  {isApplying ? 'Submitting...' : 'Submit Application'}
                </button>
                <button
                  className="cancel-application-btn"
                  onClick={() => navigate('/gigs')}
                  disabled={isApplying}
                >
                  Cancel
                </button>
              </div>
            </section>
          </main>
        </div>
      </div>
    );
  }

  return (
    <div className="gig-details-container">
      <button onClick={() => navigate(-1)} className="back-button">
        <FaArrowLeft /> Back
      </button>

      <div className="gig-header">
        <div className="gig-title-section">
          <h1>{gig.title}</h1>
          {gig.status && (
            <span className={`gig-status-badge status-${gig.status}`}>
              {gig.status === 'active' && '🟢 Active'}
              {gig.status === 'paused' && '⏸️ Paused'}
              {gig.status === 'completed' && '✅ Completed'}
            </span>
          )}
        </div>
        <div className="gig-actions">
          {isOwner ? (
            <div className="owner-actions">
              {gig.status === 'active' && (
                <>
                  <button 
                    className="status-button pause-button"
                    onClick={() => handleStatusUpdate('paused')}
                    disabled={updatingStatus}
                  >
                    <FaPause /> Pause Gig
                  </button>
                  <button 
                    className="status-button complete-button"
                    onClick={() => handleStatusUpdate('completed')}
                    disabled={updatingStatus}
                  >
                    <FaCheckCircle /> Mark as Completed
                  </button>
                </>
              )}
              {gig.status === 'paused' && (
                <button 
                  className="status-button reactivate-button"
                  onClick={() => handleStatusUpdate('active')}
                  disabled={updatingStatus}
                >
                  <FaPlay /> Reactivate Gig
                </button>
              )}
              {gig.status === 'completed' && (
                <button 
                  className="status-button reactivate-button"
                  onClick={() => handleStatusUpdate('active')}
                  disabled={updatingStatus}
                >
                  <FaPlay /> Reactivate Gig
                </button>
              )}
              <button 
                className="edit-button"
                onClick={() => navigate(`/gig/${id}/edit`)}
              >
                <FaEdit /> Edit
              </button>
              <button 
                className="applications-button"
                onClick={() => navigate(`/gig/${id}/applications`)}
              >
                <FaUser /> Manage Applications
              </button>
            </div>
          ) : (
            <button 
              className={`save-button ${isSaved ? 'saved' : ''}`}
              onClick={handleSaveGig}
            >
              {isSaved ? <FaBookmark /> : <FaRegBookmark />}
              {isSaved ? ' Saved' : ' Save'}
            </button>
          )}
        </div>
      </div>

      <div className="gig-content">
        <div className="gig-main">
          <div className="gig-image">
            <img 
              src={gig.images?.[0] || '/placeholder-gig.jpg'} 
              alt={gig.title} 
            />
          </div>
          
          <div className="gig-description">
            <h2>About This Gig</h2>
            {!user ? (
              <div className="error-state">
                <p>
                  To view the full job description, please{' '}
                  <Link to="/login" state={{ from: `/gig/${id}` }}>
                    log in
                  </Link>{' '}
                  or{' '}
                  <Link to="/signup" state={{ from: `/gig/${id}` }}>
                    create an account
                  </Link>
                  .
                </p>
              </div>
            ) : (
              <FormattedDescription text={gig.description} />
            )}
            
            <div className="gig-specs">
              <div className="spec-item">
                <span className="spec-label">Category:</span>
                <span className="spec-value">{gig.category}</span>
              </div>
              <div className="spec-item">
                <span className="spec-label">Delivery Time:</span>
                <span className="spec-value">{gig.deliveryTime} days</span>
              </div>
              <div className="spec-item">
                <span className="spec-label">Requirements:</span>
                <span className="spec-value">
                  {!user ? 'Log in to view requirements' : (gig.requirements || 'No specific requirements')}
                </span>
              </div>
            </div>
          </div>

          {/* Reviews removed - not supported yet */}
        </div>

        <div className="gig-sidebar">
          <div className="pricing-card">
            <h3>Starting at</h3>
            <div className="price">${gig.price}</div>
            <p className="delivery-time">
              Delivery in {gig.deliveryTime} {gig.deliveryTime === 1 ? 'day' : 'days'}
            </p>

            {!isOwner ? (
              <>
                {!showApplicationForm ? (
                  <button
                    className="apply-button"
                    onClick={() => {
                      if (!user) {
                        toast.info('Please log in to apply for jobs');
                        navigate('/login', { state: { from: `/gig/${id}` } });
                      } else {
                        setShowApplicationForm(true);
                      }
                    }}
                  >
                    <FaPaperPlane /> Apply Now
                  </button>
                ) : (
                  <div className="application-form">
                    <h4>Apply for this Job</h4>
                    
                    <div className="form-group">
                      <label>Cover Message *</label>
                      <textarea
                        placeholder="Tell the client why you're perfect for this gig..."
                        value={applicationMessage}
                        onChange={(e) => setApplicationMessage(e.target.value)}
                        rows={4}
                        maxLength={500}
                        required
                      />
                      <div className="character-count">
                        {applicationMessage.length}/500 characters
                      </div>
                    </div>

                    <div className="form-row">
                      <div className="form-group half-width">
                        <label>Your Proposed Rate ($)</label>
                        <input
                          type="number"
                          placeholder="e.g., 150"
                          value={proposedRate}
                          onChange={(e) => setProposedRate(e.target.value)}
                          min="0"
                          step="0.01"
                        />
                        <small>Optional - leave blank to use gig price</small>
                      </div>
                    </div>

                    <div className="form-group">
                      <label>Portfolio Link</label>
                      <input
                        type="url"
                        placeholder="https://yourportfolio.com"
                        value={portfolioLink}
                        onChange={(e) => setPortfolioLink(e.target.value)}
                      />
                      <small>Optional - showcase your previous work</small>
                    </div>

                    <div className="application-form-actions">
                      <button
                        className="submit-application-btn"
                        onClick={handleApplyToGig}
                        disabled={isApplying || !applicationMessage.trim()}
                      >
                        {isApplying ? 'Submitting...' : 'Submit Application'}
                      </button>
                      <button
                        className="cancel-application-btn"
                        onClick={() => setShowApplicationForm(false)}
                        disabled={isApplying}
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                )}
              </>
            ) : (
              <button className="contact-button">Contact Freelancers</button>
            )}

            <button className="order-button">Order Now</button>
          </div>

          <div className="freelancer-info">
            <h3>About the Client</h3>
            <div className="freelancer-header">
              <div className="client-avatar-large">
                <FaUser />
              </div>
              <div>
                {gig.isImported ? (
                  <>
                    <h4>KRE8 RSS IMPORT</h4>
                    {gig.companyName && (
                      <p className="company-name">{gig.companyName}</p>
                    )}
                  </>
                ) : (
                  <>
                    <h4>{gig.isGuest ? gig.guestName : (gig.createdBy?.fullName || 'Anonymous Client')}</h4>
                    {gig.companyName && (
                      <p className="company-name">{gig.companyName}</p>
                    )}
                    {!gig.isGuest && (
                      <div className="freelancer-rating">
                        {renderStars(5)}
                        <span>(New Client)</span>
                      </div>
                    )}
                  </>
                )}
              </div>
            </div>
            <p className="freelancer-bio">
              {gig.isImported 
                ? 'This job was imported from an RSS feed. Please follow the "How to apply" instructions to apply.' 
                : (gig.isGuest 
                  ? 'This client is posting as a guest. All communications will be handled via email.' 
                  : (gig.createdBy?.bio || 'No bio available'))}
            </p>
            {!gig.isImported && !gig.isGuest && (
              <div className="freelancer-stats">
                <div className="stat-item">
                  <span className="stat-label">Jobs Posted</span>
                  <span className="stat-value">1</span>
                </div>
                <div className="stat-item">
                  <span className="stat-label">Member since</span>
                  <span className="stat-value">{new Date(gig.createdBy?.createdAt).getFullYear()}</span>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {relatedGigs.length > 0 && (
        <div className="related-gigs">
          <h2>You May Also Like</h2>
          <div className="related-gigs-grid">
            {relatedGigs.map(relatedGig => (
              <div key={relatedGig.id} className="related-gig-card">
                <Link to={`/gig/${relatedGig.id}`}>
                  <div className="related-gig-image">
                    <img 
                      src={relatedGig.images?.[0] || '/placeholder-gig.jpg'} 
                      alt={relatedGig.title} 
                    />
                  </div>
                  <h3>{relatedGig.title}</h3>
                  <div className="related-gig-freelancer">
                    <img 
                      src={relatedGig.createdBy?.avatar || '/default-avatar.png'} 
                      alt={relatedGig.createdBy?.fullName || 'Freelancers'}
                    />
                    <span>{relatedGig.createdBy?.fullName || 'Unknown'}</span>
                  </div>
                  <div className="related-gig-rating">
                    <FaStar className="star-icon" />
                    <span>5.0</span>
                    <span className="review-count">(24)</span>
                  </div>
                  <div className="related-gig-price">From ${relatedGig.price}</div>
                </Link>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default GigDetails;
