import React, { useState, useEffect } from 'react';
import { buildApiUrl } from '../utils/api';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import './MyGigs.css';

const MyGigs = ({ userId, isCurrentUser = true }) => {
  const navigate = useNavigate();
  const [gigs, setGigs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState('all');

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

  const filteredGigs = filterStatus === 'all' 
    ? gigs 
    : gigs.filter(gig => gig.status === filterStatus);

  

  if (loading) {
    return (
      <div className="my-gigs-loading">
        <p>Loading gigs...</p>
      </div>
    );
  }

  return (
    <div className="my-gigs-container">
      <div className="my-gigs-header">
        <h2>{isCurrentUser ? 'My Gigs' : 'Gigs'}</h2>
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

      
      {filteredGigs.length === 0 ? (
        <div className="no-gigs-message">
          <p>No gigs found{filterStatus !== 'all' ? ` with status "${filterStatus}"` : ''}.</p>
          {isCurrentUser && (
            <Link to="/create-gig" className="create-gig-link">
              Create Gig
            </Link>
          )}
        </div>
      ) : (
        <div className="gigs-list">
          {filteredGigs.map(gig => (
            <div key={gig.id} className="gig-item">
              <div className="gig-item-topline">
                <span className="pill pill-category">{gig.category || 'general'}</span>
                <span className={`pill pill-status-${gig.status}`}>{gig.status || 'open'}</span>
              </div>
              <div className="gig-body">
                <div className="gig-main">
                  <h3 className="gig-title">{gig.title}</h3>
                  {gig.description && (
                    <p className="gig-description">{gig.description}</p>
                  )}
                  <div className="gig-specs-row">
                    <div className="spec"><span className="value">${gig.price}</span></div>
                    <div className="spec"><span className="value">{gig.deadline ? new Date(gig.deadline).toLocaleDateString() : '—'}</span></div>
                  </div>
                </div>
                <div className="gig-actions-column">
                  {isCurrentUser ? (
                    <>
                      <button className="btn-outline" onClick={() => navigate(`/gig/${gig.id}/edit`)}>Edit</button>
                      <button className="btn-danger" onClick={() => handleDeleteGig(gig.id, gig.title)}>Delete</button>
                    </>
                  ) : (
                    <button className="btn-primary" onClick={() => navigate(`/gig/${gig.id}`)}>View</button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default MyGigs;
