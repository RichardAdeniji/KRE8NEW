import React, { useState, useEffect } from 'react';
import { buildApiUrl } from '../utils/api';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import './MyGigs.css';

const MyGigs = ({ userId, isCurrentUser = true, showTitle = true, externalSearchQuery = '', onSearchChange = null }) => {
  const navigate = useNavigate();
  const [gigs, setGigs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState('all');
  const [internalSearchQuery, setInternalSearchQuery] = useState('');
  const searchQuery = externalSearchQuery || internalSearchQuery;
  const setSearchQuery = onSearchChange || setInternalSearchQuery;

  useEffect(() => {
    fetchUserGigs();
  }, [userId]);

  const fetchUserGigs = async () => {
    if (!userId) {
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      const token = localStorage.getItem('kre8_token');
      
      const response = await fetch(buildApiUrl(`/gigs/user/${userId}`), {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      
      const data = await response.json();
      
      if (data.success) {
        setGigs(data.gigs || []);
      } else {
        toast.error(data.message || 'Failed to load gigs');
      }
    } catch (error) {
      toast.error('Failed to load gigs');
    } finally {
      setLoading(false);
    }
  };


  const handleDeleteGig = async (gigId, gigTitle) => {
    if (!window.confirm(`Are you sure you want to delete "${gigTitle}"? This action cannot be undone.`)) {
      return;
    }

    try {
      const response = await fetch(buildApiUrl(`/gigs/${gigId}`), {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('kre8_token')}`
        }
      });

      const data = await response.json();
      
      if (data.success) {
        setGigs(gigs.filter(gig => gig.id !== gigId));
        toast.success('Gig deleted successfully');
      } else {
        toast.error(data.message || 'Failed to delete gig');
      }
    } catch (error) {
      console.error('Error deleting gig:', error);
      toast.error('Failed to delete gig');
    }
  };

  const filteredGigs = gigs.filter(gig => {
    const matchesStatus = filterStatus === 'all' || gig.status === filterStatus;
    const matchesSearch = searchQuery === '' ||
      gig.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (gig.category && gig.category.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (gig.companyName && gig.companyName.toLowerCase().includes(searchQuery.toLowerCase()));
    return matchesStatus && matchesSearch;
  });

  

  if (loading) {
    return (
      <div className="my-gigs-loading">
        <p>Loading jobs...</p>
      </div>
    );
  }

  return (
    <div className="my-gigs-container">
      {showTitle && (
        <div className="my-gigs-header">
          <div className="my-gigs-title-section">
            <h2>{isCurrentUser ? 'Active Jobs' : 'Jobs'}</h2>
            <span className="jobs-count">{filteredGigs.length} total</span>
          </div>
          <div className="gig-controls">
            {!externalSearchQuery && (
              <div className="gig-search">
                <input
                  type="text"
                  placeholder="Search jobs..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="gig-search-input"
                />
              </div>
            )}
            <div className="gig-filters">
              <button 
                className={`filter-btn ${filterStatus === 'all' ? 'active' : ''}`}
                onClick={() => setFilterStatus('all')}
              >
                All
              </button>
              <button 
                className={`filter-btn ${filterStatus === 'active' ? 'active' : ''}`}
                onClick={() => setFilterStatus('active')}
              >
                Active
              </button>
              <button 
                className={`filter-btn ${filterStatus === 'completed' ? 'active' : ''}`}
                onClick={() => setFilterStatus('completed')}
              >
                Completed
              </button>
            </div>
          </div>
        </div>
      )}

      
      {filteredGigs.length === 0 ? (
        <div className="no-gigs-message">
          <p>No jobs found{searchQuery ? ` matching "${searchQuery}"` : filterStatus !== 'all' ? ` with status "${filterStatus}"` : ''}.</p>
          {isCurrentUser && !searchQuery && (
            <Link to="/create-gig" className="create-gig-link">
              Post a Job
            </Link>
          )}
        </div>
      ) : (
        <div className="gigs-list">
          {filteredGigs.map(gig => (
            <div key={gig.id} className="gig-item">
              <div className="gig-item-header">
                <h3 className="gig-title">{gig.title}</h3>
                <span className={`gig-status gig-status-${gig.status || 'active'}`}>{gig.status || 'Active'}</span>
              </div>
              <div className="gig-item-body">
                <div className="gig-meta">
                  <span className="gig-date">{gig.createdAt ? new Date(gig.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : 'No date'}</span>
                  <span className="gig-views">{gig.views || 0} views</span>
                </div>
                <div className="gig-tags">
                  {gig.category && (
                    <span className="gig-tag">{gig.category}</span>
                  )}
                  {Array.isArray(gig.skills) && gig.skills.slice(0, 2).map((skill, idx) => (
                    <span key={idx} className="gig-tag">{skill}</span>
                  ))}
                </div>
              </div>
              <div className="gig-item-actions">
                {isCurrentUser ? (
                  <>
                    <button 
                      className="gig-action-btn delete-btn" 
                      onClick={() => handleDeleteGig(gig.id, gig.title)}
                    >
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <polyline points="3 6 5 6 21 6"/>
                        <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>
                        <line x1="10" y1="11" x2="10" y2="17"/>
                        <line x1="14" y1="11" x2="14" y2="17"/>
                      </svg>
                      Delete
                    </button>
                    <button className="gig-action-btn view-btn" onClick={() => navigate(`/gig/${gig.id}/applications`)}>
                      View Applications
                    </button>
                  </>
                ) : (
                  <button className="gig-action-btn view-btn" onClick={() => navigate(`/gig/${gig.id}`)}>
                    View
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

export default MyGigs;
