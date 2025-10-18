import React, { useState, useEffect } from 'react';
import { buildApiUrl } from '../utils/api';
import { Link, useNavigate } from 'react-router-dom';
import { FaEdit, FaEye, FaPlay, FaPause, FaCheckCircle, FaTrash } from 'react-icons/fa';
import { toast } from 'react-toastify';
import './MyGigs.css';

const MyGigs = ({ userId, isCurrentUser = true }) => {
  const navigate = useNavigate();
  const [gigs, setGigs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [updatingGigId, setUpdatingGigId] = useState(null);
  const [filterStatus, setFilterStatus] = useState('all'); // all, active, paused, completed

  useEffect(() => {
    fetchUserGigs();
  }, [userId]);

  const fetchUserGigs = async () => {
    if (!userId) {
      console.error('No userId provided');
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      const token = localStorage.getItem('kre8_token');
      
      console.log('Fetching gigs for user:', userId);
      
      const response = await fetch(buildApiUrl(`/gigs/user/${userId}`), {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });
      
      console.log('Response status:', response.status);
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      
      const data = await response.json();
      console.log('Received data:', data);
      
      if (data.success) {
        setGigs(data.gigs || []);
        console.log('Loaded gigs:', data.gigs?.length || 0);
      } else {
        console.error('Failed to load gigs:', data.message);
        toast.error(data.message || 'Failed to load gigs');
      }
    } catch (error) {
      console.error('Error fetching user gigs:', error);
      toast.error(`Failed to load gigs: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  const handleStatusUpdate = async (gigId, newStatus) => {
    try {
      setUpdatingGigId(gigId);
      const response = await fetch(buildApiUrl(`/gigs/${gigId}/status`), {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('kre8_token')}`
        },
        body: JSON.stringify({ status: newStatus })
      });

      const data = await response.json();
      
      if (data.success) {
        // Update the gig in the local state
        setGigs(gigs.map(gig => 
          gig.id === gigId ? { ...gig, status: newStatus } : gig
        ));
        toast.success(data.message);
      } else {
        toast.error(data.message || 'Failed to update gig status');
      }
    } catch (error) {
      console.error('Error updating gig status:', error);
      toast.error('Failed to update gig status');
    } finally {
      setUpdatingGigId(null);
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

  // Stats for header cards
  const totalGigs = gigs.length;
  const openGigs = gigs.filter(g => g.status === 'active').length;
  const completedGigs = gigs.filter(g => g.status === 'completed').length;
  const totalApplications = gigs.reduce((sum, g) => {
    // Prefer count on object if available, else length, else 0
    const count = (g._count && g._count.applications) ? g._count.applications : (Array.isArray(g.applications) ? g.applications.length : 0);
    return sum + count;
  }, 0);

  const getStatusBadgeClass = (status) => {
    switch(status) {
      case 'active': return 'status-badge-active';
      case 'paused': return 'status-badge-paused';
      case 'completed': return 'status-badge-completed';
      default: return '';
    }
  };

  const getStatusIcon = (status) => {
    switch(status) {
      case 'active': return '🟢';
      case 'paused': return '⏸️';
      case 'completed': return '✅';
      default: return '';
    }
  };

  if (loading) {
    return (
      <div className="my-gigs-loading">
        <div className="spinner"></div>
        <p>Loading your gigs...</p>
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
            All ({gigs.length})
          </button>
          <button 
            className={`filter-btn ${filterStatus === 'active' ? 'active' : ''}`}
            onClick={() => setFilterStatus('active')}
          >
            Active ({gigs.filter(g => g.status === 'active').length})
          </button>
          <button 
            className={`filter-btn ${filterStatus === 'paused' ? 'active' : ''}`}
            onClick={() => setFilterStatus('paused')}
          >
            Paused ({gigs.filter(g => g.status === 'paused').length})
          </button>
          <button 
            className={`filter-btn ${filterStatus === 'completed' ? 'active' : ''}`}
            onClick={() => setFilterStatus('completed')}
          >
            Completed ({gigs.filter(g => g.status === 'completed').length})
          </button>
        </div>
      </div>

      {/* Stats header */}
      <div className="my-gigs-stats">
        <div className="stat-card">
          <div className="stat-number">{totalGigs}</div>
          <div className="stat-label">Total Gigs</div>
        </div>
        <div className="stat-card">
          <div className="stat-number">{openGigs}</div>
          <div className="stat-label">Open Gigs</div>
        </div>
        <div className="stat-card">
          <div className="stat-number">{totalApplications}</div>
          <div className="stat-label">Applications</div>
        </div>
        <div className="stat-card">
          <div className="stat-number">{completedGigs}</div>
          <div className="stat-label">Completed</div>
        </div>
      </div>

      {filteredGigs.length === 0 ? (
        <div className="no-gigs-message">
          <p>No gigs found{filterStatus !== 'all' ? ` with status "${filterStatus}"` : ''}.</p>
          {isCurrentUser && (
            <Link to="/create-gig" className="create-gig-link">
              Create Your First Gig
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
                    <div className="spec"><span className="label">Budget</span><span className="value">${gig.price}</span></div>
                    <div className="spec"><span className="label">Deadline</span><span className="value">{gig.deadline ? new Date(gig.deadline).toLocaleDateString() : '—'}</span></div>
                    <div className="spec"><span className="label">Applications</span><span className="value">{(gig._count && gig._count.applications) ? gig._count.applications : (gig.applications ? gig.applications.length : 0)} total</span></div>
                    <div className="spec"><span className="label">Posted</span><span className="value">{new Date(gig.createdAt).toLocaleDateString()}</span></div>
                  </div>
                </div>
                <div className="gig-actions-column">
                  {isCurrentUser ? (
                    <>
                      <button className="btn-outline" onClick={() => navigate(`/gig/${gig.id}/applications`)}>View Apps</button>
                      <button className="btn-light" onClick={() => navigate(`/gig/${gig.id}/edit`)}>Edit</button>
                      <button className="btn-danger" onClick={() => handleDeleteGig(gig.id, gig.title)}>Delete</button>
                    </>
                  ) : (
                    <button className="btn-primary" onClick={() => navigate(`/gig/${gig.id}`)}>View Gig</button>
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
