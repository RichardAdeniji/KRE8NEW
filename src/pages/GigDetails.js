import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { FaStar, FaRegStar, FaBookmark, FaRegBookmark, FaArrowLeft, FaPause, FaPlay, FaCheckCircle, FaEdit, FaPaperPlane } from 'react-icons/fa';
import { toast } from 'react-toastify';
import { useUser } from '../context/UserContext';
import '../styles/GigDetails.css';

const GigDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useUser();
  const [showApplicationForm, setShowApplicationForm] = useState(false);
  const [applicationMessage, setApplicationMessage] = useState('');
  const [isApplying, setIsApplying] = useState(false);

  useEffect(() => {
    const fetchGigDetails = async () => {
      try {
        setLoading(true);
        const [gigResponse, savedResponse] = await Promise.all([
          fetch(`/api/gigs/${id}`),
          fetch('/api/saved-gigs')
        ]);

        const gigData = await gigResponse.json();
        const savedData = await savedResponse.json();

        if (gigData.success) {
          setGig(gigData.gig);
          // Check if current gig is saved
          if (savedData.success) {
            const isGigSaved = savedData.savedGigs.some(sg => sg.gigId === id);
            setIsSaved(isGigSaved);
          }

          // Fetch related gigs
          const relatedResponse = await fetch(`/api/gigs?category=${gigData.gig.category}&limit=4`);
          const relatedData = await relatedResponse.json();
          if (relatedData.success) {
            // Filter out the current gig from related gigs
            const filteredGigs = relatedData.gigs.filter(g => g.id !== id);
            setRelatedGigs(filteredGigs);
          }
        } else {
          toast.error('Failed to load gig details');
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

  const handleSaveGig = async () => {
    if (!user) {
      toast.info('Please log in to save gigs');
      navigate('/login', { state: { from: `/gig/${id}` } });
      return;
    }

    try {
      const response = await fetch(`/api/saved-gigs/${id}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`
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
      const response = await fetch(`/api/gigs/${id}/status`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`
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

    try {
      setIsApplying(true);
      const response = await fetch(`/api/gigs/${id}/apply`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify({
          message: applicationMessage.trim() || 'I am interested in this gig and would like to apply.'
        })
      });

      const data = await response.json();

      if (data.success) {
        toast.success('Application submitted successfully!');
        setShowApplicationForm(false);
        setApplicationMessage('');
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
    return (
      <div className="loading-container">
        <div className="spinner"></div>
        <p>Loading gig details...</p>
      </div>
    );
  }

  if (!gig) {
    return (
      <div className="error-container">
        <h2>Gig not found</h2>
        <p>The gig you're looking for doesn't exist or has been removed.</p>
        <Link to="/gigs" className="back-button">
          <FaArrowLeft /> Back to Gigs
        </Link>
      </div>
    );
  }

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
                <span className="rating-number">5.0</span>
                <div className="stars">
                  {renderStars(5)}
                  <span className="review-count">(24 reviews)</span>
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
                    <textarea
                      placeholder="Tell the creator why you're perfect for this gig..."
                      value={applicationMessage}
                      onChange={(e) => setApplicationMessage(e.target.value)}
                      rows={4}
                      maxLength={500}
                    />
                    <div className="application-form-actions">
                      <button
                        className="cancel-application"
                        onClick={() => {
                          setShowApplicationForm(false);
                          setApplicationMessage('');
                        }}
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
