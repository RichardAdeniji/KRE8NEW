import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { FaEdit, FaEye, FaPlay, FaPause, FaCheckCircle, FaTrash } from 'react-icons/fa';
import { toast } from 'react-toastify';
import './MyGigs.css';

const MyGigs = ({ userId }) => {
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
      const token = localStorage.getItem('token');
      
      console.log('Fetching gigs for user:', userId);
      
      const response = await fetch(`http://localhost:5000/api/gigs/user/${userId}`, {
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
      const response = await fetch(`/api/gigs/${gigId}/status`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`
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
      const response = await fetch(`/api/gigs/${gigId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`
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
        <h2>My Gigs</h2>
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

      {filteredGigs.length === 0 ? (
        <div className="no-gigs-message">
          <p>No gigs found{filterStatus !== 'all' ? ` with status "${filterStatus}"` : ''}.</p>
          <Link to="/create-gig" className="create-gig-link">
            Create Your First Gig
          </Link>
        </div>
      ) : (
        <div className="gigs-list">
          {filteredGigs.map(gig => (
            <div key={gig.id} className="gig-item">
              <div className="gig-item-header">
                <div className="gig-item-title-section">
                  <h3>{gig.title}</h3>
                  <span className={`status-badge ${getStatusBadgeClass(gig.status)}`}>
                    {getStatusIcon(gig.status)} {gig.status}
                  </span>
                </div>
                <div className="gig-item-actions">
                  <Link to={`/gig/${gig.id}`} className="action-btn view-btn" title="View">
                    <FaEye />
                  </Link>
                  <Link to={`/gig/${gig.id}/edit`} className="action-btn edit-btn" title="Edit">
                    <FaEdit />
                  </Link>
                  
                  {gig.status === 'active' && (
                    <>
                      <button 
                        className="action-btn pause-btn"
                        onClick={() => handleStatusUpdate(gig.id, 'paused')}
                        disabled={updatingGigId === gig.id}
                        title="Pause Gig"
                      >
                        <FaPause />
                      </button>
                      <button 
                        className="action-btn complete-btn"
                        onClick={() => handleStatusUpdate(gig.id, 'completed')}
                        disabled={updatingGigId === gig.id}
                        title="Mark as Completed"
                      >
                        <FaCheckCircle />
                      </button>
                    </>
                  )}
                  
                  {(gig.status === 'paused' || gig.status === 'completed') && (
                    <button 
                      className="action-btn reactivate-btn"
                      onClick={() => handleStatusUpdate(gig.id, 'active')}
                      disabled={updatingGigId === gig.id}
                      title="Reactivate Gig"
                    >
                      <FaPlay />
                    </button>
                  )}
                  
                  <button 
                    className="action-btn delete-btn"
                    onClick={() => handleDeleteGig(gig.id, gig.title)}
                    title="Delete Gig"
                  >
                    <FaTrash />
                  </button>
                </div>
              </div>
              
              <div className="gig-item-details">
                <p className="gig-description">{gig.description}</p>
                <div className="gig-meta">
                  <span className="gig-category">{gig.category}</span>
                  <span className="gig-price">${gig.price}</span>
                  <span className="gig-delivery">{gig.deliveryTime} days</span>
                  <span className="gig-date">
                    Created {new Date(gig.createdAt).toLocaleDateString()}
                  </span>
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
