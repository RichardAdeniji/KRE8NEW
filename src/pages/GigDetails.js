import React, { useState, useEffect } from 'react';
import { buildApiUrl } from '../utils/api';
import { useParams, useNavigate, Link, useLocation } from 'react-router-dom';
import { FaStar, FaRegStar, FaBookmark, FaRegBookmark, FaArrowLeft, FaPause, FaPlay, FaCheckCircle, FaEdit, FaPaperPlane, FaUser } from 'react-icons/fa';
import { toast } from 'react-toastify';
import { useUser } from '../context/UserContext';
import { useNotifications } from '../context/NotificationContext';
import '../styles/GigDetails.css';

const GigDetails = () => {
  const { id } = useParams();
  const locationHook = useLocation();
  const navigate = useNavigate();
  const { user } = useUser();
  const { addNotification } = useNotifications();
  const [gig, setGig] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isSaved, setIsSaved] = useState(false);
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [relatedGigs, setRelatedGigs] = useState([]);
  const [showApplicationForm, setShowApplicationForm] = useState(false);
  const [applicationMessage, setApplicationMessage] = useState('');
  const [proposedRate, setProposedRate] = useState('');
  const [proposedDeliveryTime, setProposedDeliveryTime] = useState('');
  const [portfolioLink, setPortfolioLink] = useState('');
  const [isApplying, setIsApplying] = useState(false);

  useEffect(() => {
    const fetchGigDetails = async () => {
      try {
        setLoading(true);
        const gigResponse = await fetch(buildApiUrl(`/gigs/${id}`));
        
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
  }, [id, navigate, user]);

  // If URL has ?apply=1, open the full apply view
  useEffect(() => {
    const params = new URLSearchParams(locationHook.search);
    if (params.get('apply') === '1') {
      setShowApplicationForm(true);
    }
  }, [locationHook.search]);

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
      toast.info('Please log in to apply for gigs');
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
          proposedDeliveryTime: proposedDeliveryTime ? parseInt(proposedDeliveryTime) : null,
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
        
        setShowApplicationForm(false);
        setApplicationMessage('');
        setProposedRate('');
        setProposedDeliveryTime('');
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
    return (
      <div className="gig-details-container">
        <div className="loading-state">
          <div className="spinner"></div>
          <p>Loading gig details...</p>
        </div>
      </div>
    );
  }

  // Show error state if gig is not found
  if (!gig) {
    return (
      <div className="gig-details-container">
        <button onClick={() => navigate(-1)} className="back-button">
          <FaArrowLeft /> Back
        </button>
        <div className="error-state">
          <h2>Gig Not Found</h2>
          <p>The gig you're looking for doesn't exist or has been removed.</p>
          <button onClick={() => navigate('/gigs')} className="btn-primary">
            Browse Gigs
          </button>
        </div>
      </div>
    );
  }

  // Full-page Apply view
  if (showApplicationForm) {
    return (
      <div className="apply-page-container">
        <button onClick={() => navigate('/gigs')} className="back-button">
          <FaArrowLeft /> Back to Gigs
        </button>

        <div className="apply-page-header">
          <h1>Apply for <span className="highlight">Gig</span></h1>
          <p>Make your best pitch and land this opportunity</p>
        </div>

        <div className="apply-grid">
          {/* Left: Gig Details Card */}
          <aside className="apply-gig-card">
            <h3>Gig Details</h3>
            <div className="apply-gig-summary">
              <div className="apply-gig-title">
                <span className="category-pill">{gig.category}</span>
                <h4>{gig.title}</h4>
                <div className="byline">by {gig.createdBy?.fullName || 'Unknown'}</div>
              </div>

              {gig.description && (
                <p className="apply-gig-description">
                  {gig.description.length > 300 ? `${gig.description.slice(0, 300)}…` : gig.description}
                </p>
              )}

              <ul className="apply-gig-meta">
                <li>
                  <span className="meta-label">Budget</span>
                  <span className="meta-value">{gig.negotiable ? 'Negotiable' : (gig.priceRange ? `₦${gig.priceRange}` : (gig.price === 0 ? 'Negotiable' : `₦${gig.price}`))}</span>
                </li>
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
                <div className="form-group half-width">
                  <label>Delivery Time (days)</label>
                  <input
                    type="number"
                    placeholder="e.g., 7"
                    value={proposedDeliveryTime}
                    onChange={(e) => setProposedDeliveryTime(e.target.value)}
                    min="1"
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
                  className="btn-secondary"
                  onClick={() => setShowApplicationForm(false)}
                  disabled={isApplying}
                >
                  Cancel
                </button>
                <button
                  className="btn-primary submit-application"
                  onClick={handleApplyToGig}
                  disabled={isApplying || !applicationMessage.trim()}
                >
                  {isApplying ? 'Submitting...' : 'Submit Application'}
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
          {user && gig.createdById === user.id ? (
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
            <p>{gig.description}</p>
            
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
                  {gig.requirements || 'No specific requirements'}
                </span>
              </div>
            </div>
          </div>

          <div className="gig-reviews">
            <h2>Reviews</h2>
            <div className="rating-summary">
              <div className="average-rating">
                <span className="rating-number">New</span>
                <div className="stars">
                  {renderStars(0)}
                  <span className="review-count">(No reviews yet)</span>
                </div>
              </div>
            </div>
            {/* Reviews list would go here */}
          </div>
        </div>

        <div className="gig-sidebar">
          <div className="pricing-card">
            <h3>Starting at</h3>
            <div className="price">${gig.price}</div>
            <p className="delivery-time">
              Delivery in {gig.deliveryTime} {gig.deliveryTime === 1 ? 'day' : 'days'}
            </p>

            {user && gig.createdById !== user.id ? (
              <>
                {!showApplicationForm ? (
                  <button
                    className="apply-button"
                    onClick={() => setShowApplicationForm(true)}
                  >
                    <FaPaperPlane /> Apply Now
                  </button>
                ) : (
                  <div className="application-form">
                    <h4>Apply for this Gig</h4>
                    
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
                      
                      <div className="form-group half-width">
                        <label>Delivery Time (days)</label>
                        <input
                          type="number"
                          placeholder="e.g., 7"
                          value={proposedDeliveryTime}
                          onChange={(e) => setProposedDeliveryTime(e.target.value)}
                          min="1"
                        />
                        <small>Optional - leave blank to use gig timeline</small>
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
                        className="cancel-application"
                        onClick={() => {
                          setShowApplicationForm(false);
                          setApplicationMessage('');
                          setProposedRate('');
                          setProposedDeliveryTime('');
                          setPortfolioLink('');
                        }}
                        disabled={isApplying}
                      >
                        Cancel
                      </button>
                      <button
                        className="submit-application"
                        onClick={handleApplyToGig}
                        disabled={isApplying || !applicationMessage.trim()}
                      >
                        {isApplying ? 'Submitting...' : 'Submit Application'}
                      </button>
                    </div>
                  </div>
                )}
              </>
            ) : (
              <button className="contact-button">Contact Creator</button>
            )}

            <button className="order-button">Order Now</button>
          </div>

          <div className="creator-info">
            <h3>About the Creator</h3>
            <div className="creator-header">
              <img 
                src={gig.createdBy?.avatar || '/default-avatar.png'} 
                alt={gig.createdBy?.fullName || 'Creator'}
                className="creator-avatar"
              />
              <div>
                <h4>{gig.createdBy?.fullName || 'Unknown'}</h4>
                <div className="creator-rating">
                  {renderStars(5)}
                  <span>(24)</span>
                </div>
              </div>
            </div>
            <p className="creator-bio">
              {gig.createdBy?.bio || 'No bio available'}
            </p>
            <div className="creator-meta">
              <div className="meta-item">
                <span className="meta-label">From</span>
                <span className="meta-value">{gig.createdBy?.location || 'Not specified'}</span>
              </div>
              <div className="meta-item">
                <span className="meta-label">Member since</span>
                <span className="meta-value">
                  {new Date(gig.createdBy?.createdAt).getFullYear() || 'N/A'}
                </span>
              </div>
            </div>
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
                  <div className="related-gig-creator">
                    <img 
                      src={relatedGig.createdBy?.avatar || '/default-avatar.png'} 
                      alt={relatedGig.createdBy?.fullName || 'Creator'}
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
